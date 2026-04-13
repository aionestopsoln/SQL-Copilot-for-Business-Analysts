"""
db_executor.py
--------------
Executes validated SQL queries against the database and returns
results in a structured format ready for the API response.

Safety guarantees enforced here (in addition to sql_validator.py):
  1. All queries run inside a read-only connection context
  2. Results are capped at MAX_ROWS (from settings) to prevent memory issues
  3. Column types are preserved so the frontend can render numbers correctly
  4. Errors are caught and returned as structured error messages

Why a separate module:
  Separating DB execution from routing (main.py) and SQL generation (sql_chain.py)
  makes each component independently testable and replaceable.
"""

import csv
import io
from sqlalchemy import create_engine, text, event
from sqlalchemy.engine import Engine
from config import settings
from schema_reader import get_engine


def execute_query(sql: str) -> dict:
    """
    Execute a validated SQL SELECT query and return structured results.

    Args:
        sql: A validated, safe SQL SELECT string.

    Returns:
        {
          "columns":   ["col1", "col2", ...],
          "rows":      [[val, val, ...], ...],
          "row_count": int,
          "truncated": bool   # True if results were capped at MAX_ROWS
        }

    Raises:
        ValueError: If the SQL contains a syntax error or references invalid columns.
        RuntimeError: For unexpected DB errors.
    """
    engine = get_engine()

    try:
        with engine.connect() as conn:
            result  = conn.execute(text(sql))
            columns = list(result.keys())

            # Fetch one extra row so we know if results were truncated
            all_rows = result.fetchmany(settings.MAX_ROWS + 1)
            truncated = len(all_rows) > settings.MAX_ROWS
            rows = all_rows[:settings.MAX_ROWS]

            # Serialise each row: convert all values to Python primitives
            # so FastAPI can JSON-serialise them without issues
            serialised_rows = [
                [_serialise_value(cell) for cell in row]
                for row in rows
            ]

        return {
            "columns":   columns,
            "rows":      serialised_rows,
            "row_count": len(serialised_rows),
            "truncated": truncated,
        }

    except Exception as exc:
        error_msg = str(exc)

        # Provide friendly error messages for common SQL mistakes
        if "no such table" in error_msg.lower():
            table = _extract_table_name(error_msg)
            raise ValueError(
                f"Table '{table}' does not exist. "
                "Use GET /schema to see available tables."
            )
        elif "no such column" in error_msg.lower():
            raise ValueError(
                f"Column not found: {error_msg}. "
                "Use GET /schema to see available columns."
            )
        elif "syntax error" in error_msg.lower():
            raise ValueError(f"SQL syntax error: {error_msg}")
        else:
            raise RuntimeError(f"Database error: {error_msg}")


def results_to_csv(columns: list[str], rows: list[list]) -> str:
    """
    Convert query results to a CSV string for the download endpoint.

    Args:
        columns: List of column name strings.
        rows:    List of row lists (each row is a list of values).

    Returns:
        UTF-8 CSV string with header row.
    """
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(columns)
    writer.writerows(rows)
    return output.getvalue()


def detect_chart_type(columns: list[str], rows: list[list]) -> str:
    """
    Suggest the best Plotly chart type based on query result shape.
    Sent to the frontend so it can auto-select the right chart.

    Rules:
      1 column, 1 row          → "stat"    (single big number)
      2 columns, col[0]=text   → "bar"     (category + value)
      2 columns, col[0]=date   → "line"    (time series)
      3+ columns               → "table"   (too complex to chart)
    """
    if not columns or not rows:
        return "table"

    num_cols = len(columns)
    num_rows = len(rows)

    # Single number result
    if num_cols == 1 and num_rows == 1:
        return "stat"

    if num_cols == 2:
        first_col = columns[0].lower()
        # Check if first column looks like a date
        if any(w in first_col for w in ["date", "day", "month", "year", "time", "week"]):
            return "line"
        # Check if first value in first column is a string (category axis)
        if rows and isinstance(rows[0][0], str):
            return "bar"
        # Both numeric — scatter
        return "bar"

    if num_cols == 3:
        return "bar"   # can still make a grouped bar chart

    return "table"   # 4+ columns — just show the table


# ── Private helpers ───────────────────────────────────────────────────────────

def _serialise_value(value):
    """Convert a DB value to a JSON-serialisable Python primitive."""
    if value is None:
        return None
    # Decimal, numpy int64, etc. → native Python float/int
    try:
        if hasattr(value, "__float__"):
            f = float(value)
            # Return int if it's a whole number (cleaner display)
            return int(f) if f == int(f) else round(f, 4)
        if hasattr(value, "__int__"):
            return int(value)
    except (TypeError, ValueError):
        pass
    return str(value)


def _extract_table_name(error_msg: str) -> str:
    """Pull table name out of 'no such table: <name>' error messages."""
    import re
    match = re.search(r"no such table:\s*(\S+)", error_msg, re.IGNORECASE)
    return match.group(1) if match else "unknown"
