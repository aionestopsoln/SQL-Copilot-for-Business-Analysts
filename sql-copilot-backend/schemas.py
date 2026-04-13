"""
schemas.py
----------
All Pydantic models (request bodies + response shapes) for the SQL Copilot API.

FastAPI uses these for:
  - Automatic request validation (invalid body → 422 before any logic runs)
  - Auto-generated Swagger docs at /docs
  - Response serialisation

Frontend developers can use this file as the single API contract reference.
"""

from pydantic import BaseModel, Field
from typing import Optional, Any


# ── Request models ────────────────────────────────────────────────────────────

class QueryRequest(BaseModel):
    """
    Body for POST /query

    Fields:
        question   : Natural language question from the user.
        session_id : Optional UUID for query history grouping (unused in v1).
    """
    question:   str           = Field(..., min_length=1, max_length=1000,
                                      description="Plain English question about your data")
    session_id: Optional[str] = Field(None, description="Optional session UUID")

    class Config:
        json_schema_extra = {
            "example": {
                "question":   "Show me top 5 products by total revenue",
                "session_id": None,
            }
        }


class ExplainRequest(BaseModel):
    """Body for POST /query/explain"""
    sql: str = Field(..., min_length=1, description="SQL query to explain in plain English")

    class Config:
        json_schema_extra = {
            "example": {
                "sql": "SELECT name, SUM(total_price) FROM orders JOIN products ON orders.product_id = products.id GROUP BY name ORDER BY SUM(total_price) DESC LIMIT 5"
            }
        }


class CSVRequest(BaseModel):
    """Body for POST /export/csv"""
    columns: list[str]      = Field(..., description="Column headers")
    rows:    list[list[Any]] = Field(..., description="Row data")


# ── Response models ───────────────────────────────────────────────────────────

class QueryResponse(BaseModel):
    """
    Response from POST /query — the main API endpoint.

    Fields:
        question   : The original user question (echoed back).
        sql        : The LLM-generated SQL query.
        columns    : List of column names from the result set.
        rows       : List of rows — each row is a list of values.
        row_count  : Number of rows returned.
        truncated  : True if results were capped at MAX_ROWS.
        chart_type : Suggested Plotly chart type ('bar','line','stat','table').
        session_id : Session UUID (generated if not provided).
    """
    question:   str            = Field(..., description="Original user question")
    sql:        str            = Field(..., description="Generated SQL query")
    columns:    list[str]      = Field(..., description="Column names")
    rows:       list[list[Any]]= Field(..., description="Query result rows")
    row_count:  int            = Field(..., description="Number of rows returned")
    truncated:  bool           = Field(False, description="True if results were capped")
    chart_type: str            = Field("table", description="Suggested chart type")
    session_id: str            = Field(..., description="Session UUID")

    class Config:
        json_schema_extra = {
            "example": {
                "question":   "Top 5 products by revenue",
                "sql":        "SELECT p.name, SUM(o.total_price) as revenue FROM orders o JOIN products p ON o.product_id = p.id GROUP BY p.name ORDER BY revenue DESC LIMIT 5",
                "columns":    ["name", "revenue"],
                "rows":       [["Wireless Headphones", 12450.0], ["Laptop Stand", 9870.5]],
                "row_count":  2,
                "truncated":  False,
                "chart_type": "bar",
                "session_id": "abc123",
            }
        }


class ExplainResponse(BaseModel):
    """Response from POST /query/explain"""
    explanation: str = Field(..., description="Plain English explanation of the SQL")


class SchemaResponse(BaseModel):
    """Response from GET /schema"""
    schema:     dict      = Field(..., description="Table → columns mapping")
    row_counts: dict      = Field({},  description="Table → row count mapping")
    tables:     list[str] = Field(..., description="List of all table names")


class HealthResponse(BaseModel):
    """Response from GET /health"""
    status:       str  = Field(..., description="Always 'ok' if server is up")
    db_connected: bool = Field(..., description="True if database is reachable")
    llm_model:    str  = Field(..., description="Ollama model name in use")
    ollama_url:   str  = Field(..., description="Ollama server URL")
    database_url: str  = Field(..., description="Database URL (password masked)")


class SuggestResponse(BaseModel):
    """Response from GET /suggest"""
    questions: list[str] = Field(..., description="Suggested example questions")
