"""
schema_reader.py
----------------
Reads the database schema (table names + column names + types)
and formats it as text that gets injected into the LLM prompt.

Why this matters:
  Without the schema, the LLM has to guess table/column names and
  will produce wrong SQL. With the schema, it knows exactly what
  exists and writes accurate, runnable queries.

Example output injected into the LLM prompt:
  Table: products | Columns: id (INTEGER), name (TEXT), price (REAL), stock (INTEGER)
  Table: customers | Columns: id (INTEGER), name (TEXT), email (TEXT), city (TEXT)
  Table: orders | Columns: id (INTEGER), customer_id (INTEGER), total_price (REAL)

Singleton pattern:
  Schema is read once on first call and cached for the lifetime of
  the server process. Call reset_schema_cache() after schema changes.
"""

from sqlalchemy import create_engine, inspect, text
from config import settings

# Module-level cache — schema text computed once, reused on every request
_schema_text_cache: str | None = None
_schema_dict_cache: dict | None = None


def get_engine():
    """Return a SQLAlchemy engine for the configured database."""
    connect_args = {}
    if "sqlite" in settings.DATABASE_URL:
        # SQLite: allow use across threads (needed for FastAPI async)
        connect_args["check_same_thread"] = False
    return create_engine(settings.DATABASE_URL, connect_args=connect_args)


def get_schema_text() -> str:
    """
    Return the database schema as a plain-text string for LLM injection.

    Format:
        Table: <name> | Columns: <col> (<TYPE>), <col> (<TYPE>), ...

    Returns cached result on subsequent calls.
    """
    global _schema_text_cache

    if _schema_text_cache is not None:
        return _schema_text_cache

    engine = get_engine()
    insp   = inspect(engine)
    tables = insp.get_table_names()

    if not tables:
        return "No tables found in the database."

    lines = []
    for table in tables:
        columns  = insp.get_columns(table)
        col_defs = ", ".join(
            f"{col['name']} ({str(col['type']).upper()})"
            for col in columns
        )
        lines.append(f"Table: {table} | Columns: {col_defs}")

    _schema_text_cache = "\n".join(lines)
    return _schema_text_cache


def get_schema_dict() -> dict:
    """
    Return the database schema as a structured dict for the /schema API endpoint.

    Format:
        {
          "table_name": [
            {"name": "col", "type": "TEXT"},
            ...
          ]
        }

    Used by the React frontend to render the schema drawer.
    """
    global _schema_dict_cache

    if _schema_dict_cache is not None:
        return _schema_dict_cache

    engine = get_engine()
    insp   = inspect(engine)
    tables = insp.get_table_names()

    result = {}
    for table in tables:
        columns = insp.get_columns(table)
        result[table] = [
            {
                "name":     col["name"],
                "type":     str(col["type"]).upper(),
                "nullable": col.get("nullable", True),
            }
            for col in columns
        ]

    _schema_dict_cache = result
    return result


def get_row_counts() -> dict[str, int]:
    """
    Return approximate row counts for each table.
    Shown in the schema drawer so users know table sizes.
    """
    engine = get_engine()
    counts = {}
    insp   = inspect(engine)
    with engine.connect() as conn:
        for table in insp.get_table_names():
            try:
                row = conn.execute(text(f"SELECT COUNT(*) FROM {table}")).fetchone()
                counts[table] = row[0] if row else 0
            except Exception:
                counts[table] = -1
    return counts


def is_db_connected() -> bool:
    """Return True if the database is reachable."""
    try:
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def reset_schema_cache():
    """
    Clear cached schema so it is re-read on the next request.
    Call this via POST /reload-schema if the DB schema changes at runtime.
    """
    global _schema_text_cache, _schema_dict_cache
    _schema_text_cache = None
    _schema_dict_cache = None
