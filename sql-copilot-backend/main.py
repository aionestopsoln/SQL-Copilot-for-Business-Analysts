"""
main.py
-------
FastAPI application for the SQL Copilot.

API Endpoints:
  GET  /               → server status page
  GET  /health         → health check (DB + Ollama status)
  GET  /schema         → database schema + row counts
  GET  /suggest        → LLM-generated example questions
  POST /query          → main endpoint: question → SQL → results
  POST /query/explain  → explain a SQL query in plain English
  POST /export/csv     → download query results as a CSV file
  POST /reload-schema  → clear cached schema (after DB changes)

Architecture:
  main.py
  ├── schemas.py       — Pydantic request/response models
  ├── config.py        — settings from .env
  ├── schema_reader.py — reads DB structure for LLM prompt + /schema endpoint
  ├── sql_chain.py     — calls Ollama to generate SQL and explanations
  ├── sql_validator.py — blocks dangerous queries before execution
  └── db_executor.py   — runs validated SQL, serialises results

Run:
  uvicorn main:app --reload --port 8001

Note: Use port 8001 so it does not clash with the Voice RAG backend on 8000.

Prerequisites:
  1. ollama serve
  2. python create_sample_db.py   (run once)
  3. pip install -r requirements.txt
"""

import uuid
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from config        import settings
from schemas       import (
    QueryRequest, QueryResponse,
    ExplainRequest, ExplainResponse,
    CSVRequest, SchemaResponse,
    HealthResponse, SuggestResponse,
)
from schema_reader import (
    get_schema_dict, get_row_counts,
    is_db_connected, reset_schema_cache,
    get_schema_text,
)
from sql_chain     import generate_sql, explain_sql, suggest_queries
from sql_validator import validate_sql, clean_sql
from db_executor   import execute_query, results_to_csv, detect_chart_type


# ── App setup ─────────────────────────────────────────────────────────────────

app = FastAPI(
    title       = "SQL Copilot API",
    description = (
        "Convert plain English questions into SQL queries using a local Ollama LLM. "
        "Read-only queries only — the AI cannot modify your data."
    ),
    version  = "1.0.0",
    docs_url = "/docs",
    redoc_url= "/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins     = ["*"],   # tighten for production
    allow_credentials = True,
    allow_methods     = ["*"],
    allow_headers     = ["*"],
)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/", tags=["General"])
async def root():
    """Server status page — quick sanity check."""
    return {
        "service": "SQL Copilot API",
        "status":  "running",
        "docs":    "http://localhost:8000/docs",
        "health":  "http://localhost:8000/health",
    }


@app.get("/health", response_model=HealthResponse, tags=["General"])
async def health():
    """
    Health check endpoint.
    The React frontend polls this on page load to show the status badge.

    Returns:
        db_connected : True if the SQLite/PostgreSQL database is reachable.
        llm_model    : Which Ollama model is configured.
        ollama_url   : The Ollama server URL.
        database_url : Database URL with password masked.
    """
    # Mask password in DB URL for safe display
    db_url_safe = settings.DATABASE_URL
    if "@" in db_url_safe:
        # postgresql://user:PASSWORD@host/db → postgresql://user:***@host/db
        parts        = db_url_safe.split("@")
        creds        = parts[0].rsplit(":", 1)
        db_url_safe  = f"{creds[0]}:***@{parts[1]}"

    return HealthResponse(
        status       = "ok",
        db_connected = is_db_connected(),
        llm_model    = settings.LLM_MODEL,
        ollama_url   = settings.OLLAMA_BASE_URL,
        database_url = db_url_safe,
    )


@app.get("/schema", response_model=SchemaResponse, tags=["Database"])
async def schema():
    """
    Return the full database schema and approximate row counts.
    Used by the React frontend to render the schema drawer sidebar.
    """
    schema_dict = get_schema_dict()
    row_counts  = get_row_counts()
    return SchemaResponse(
        schema     = schema_dict,
        row_counts = row_counts,
        tables     = list(schema_dict.keys()),
    )


@app.get("/suggest", response_model=SuggestResponse, tags=["Query"])
async def suggest():
    """
    Use the LLM to generate 6 example questions the user could ask.
    Displayed as clickable hint chips in the React frontend.
    """
    schema_dict = get_schema_dict()
    table_names = list(schema_dict.keys())

    try:
        questions = suggest_queries(table_names)
    except Exception:
        # Fallback static questions if LLM fails
        questions = [
            "Show me the top 10 products by price",
            "How many orders were placed this month?",
            "Which customers placed the most orders?",
            "What is the total revenue by product category?",
            "Show me all pending orders",
            "What is the average order value?",
        ]

    return SuggestResponse(questions=questions)


@app.post("/query", response_model=QueryResponse, tags=["Query"])
async def query(req: QueryRequest):
    """
    Main endpoint — converts a natural language question into SQL and executes it.

    Full request flow:
      1. Validate request (Pydantic — automatic)
      2. Generate SQL from question using Ollama LLM
      3. Clean the SQL output (strip markdown fences etc.)
      4. Validate SQL for safety (block DROP, DELETE, etc.)
      5. Execute query against the database
      6. Detect best chart type for the result shape
      7. Return results + SQL + chart hint

    Args:
        req: QueryRequest with `question` (required) and `session_id` (optional).

    Returns:
        QueryResponse with SQL, columns, rows, chart_type, session_id.

    Raises:
        400: Empty question, unsafe SQL, or SQL execution error.
        503: Ollama not running or model not found.
    """
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    session_id = req.session_id or str(uuid.uuid4())

    # ── Step 1: Generate SQL ──────────────────────────────────────────────
    try:
        raw_sql = generate_sql(req.question)
    except ConnectionError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    # ── Step 2: Clean SQL (strip markdown etc.) ───────────────────────────
    sql = clean_sql(raw_sql)

    if not sql:
        raise HTTPException(
            status_code=503,
            detail="LLM returned an empty SQL query. Try rephrasing your question."
        )

    # ── Step 3: Validate SQL safety ───────────────────────────────────────
    is_safe, reason = validate_sql(sql)
    if not is_safe:
        raise HTTPException(
            status_code=400,
            detail=f"Unsafe query blocked: {reason}. Only SELECT queries are allowed."
        )

    # ── Step 4: Execute query ─────────────────────────────────────────────
    try:
        results = execute_query(sql)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    # ── Step 5: Detect chart type ─────────────────────────────────────────
    chart_type = detect_chart_type(results["columns"], results["rows"])

    return QueryResponse(
        question   = req.question,
        sql        = sql,
        columns    = results["columns"],
        rows       = results["rows"],
        row_count  = results["row_count"],
        truncated  = results["truncated"],
        chart_type = chart_type,
        session_id = session_id,
    )


@app.post("/query/explain", response_model=ExplainResponse, tags=["Query"])
async def explain(req: ExplainRequest):
    """
    Explain a SQL query in plain English.
    Called when the user clicks "Explain this SQL" in the frontend.

    Args:
        req: ExplainRequest with `sql` field.

    Returns:
        ExplainResponse with a 2-3 sentence plain English explanation.
    """
    if not req.sql.strip():
        raise HTTPException(status_code=400, detail="SQL cannot be empty.")

    try:
        explanation = explain_sql(req.sql)
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Explanation failed: {exc}")

    return ExplainResponse(explanation=explanation)


@app.post("/export/csv", response_class=PlainTextResponse, tags=["Export"])
async def export_csv(req: CSVRequest):
    """
    Convert query results to a downloadable CSV file.
    Called when the user clicks "Download CSV" in the frontend.

    Args:
        req: CSVRequest with `columns` and `rows`.

    Returns:
        CSV text as a plain text response with download headers.
    """
    csv_content = results_to_csv(req.columns, req.rows)
    return PlainTextResponse(
        content     = csv_content,
        media_type  = "text/csv",
        headers     = {"Content-Disposition": "attachment; filename=query_results.csv"},
    )


@app.post("/reload-schema", tags=["Admin"])
async def reload_schema():
    """
    Clear the cached database schema so it is re-read on the next request.
    Call this after adding new tables to the database without restarting the server.
    """
    reset_schema_cache()
    return {
        "status":  "schema cache cleared",
        "message": "Schema will be re-read on the next /query or /schema request.",
    }
