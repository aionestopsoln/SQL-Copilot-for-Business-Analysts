"""
sql_chain.py
------------
Uses Ollama (local, free LLM) to:
  1. generate_sql()  — convert a natural language question into a SQL query
  2. explain_sql()   — explain a SQL query in plain English for non-technical users

How it works:
  1. Build a prompt: system instructions + DB schema + user question
  2. Call Ollama LLM (llama3.2:3b by default — runs on CPU)
  3. Clean the output (strip markdown fences the model may add)
  4. Return the raw SQL string

Key prompt engineering decisions:
  - temperature=0 → deterministic output (we need exact SQL, not creative text)
  - "Return ONLY the SQL" → prevents the model from explaining instead of coding
  - Schema included verbatim → model knows exact table and column names
  - "SQLite syntax" → targets the specific DB dialect
"""

import re
from langchain_ollama import OllamaEmbeddings   # noqa: imported for module completeness
from langchain_community.llms import Ollama
from schema_reader import get_schema_text
from sql_validator import clean_sql
from config import settings


def _get_llm(temperature: float = None) -> Ollama:
    """Return a configured Ollama LLM instance."""
    temp = temperature if temperature is not None else settings.LLM_TEMPERATURE
    return Ollama(
        model       = settings.LLM_MODEL,
        base_url    = settings.OLLAMA_BASE_URL,
        temperature = temp,
        num_predict = settings.LLM_MAX_TOKENS,
    )


def generate_sql(question: str) -> str:
    """
    Convert a natural language question into a SQL SELECT query.

    Args:
        question: Plain English question from the user.
                  e.g. "Show me top 5 products by revenue"

    Returns:
        A clean SQL string ready for validation and execution.
        e.g. "SELECT name, SUM(total_price) FROM orders
               JOIN products ON orders.product_id = products.id
               GROUP BY name ORDER BY SUM(total_price) DESC LIMIT 5"

    Raises:
        ConnectionError : Ollama is not running.
        RuntimeError    : LLM returned empty or unparseable output.
    """
    schema = get_schema_text()
    llm    = _get_llm(temperature=0.0)   # deterministic for SQL

    prompt = f"""You are an expert SQL developer. Your job is to write SQLite queries.

DATABASE SCHEMA:
{schema}

RULES:
1. Return ONLY the SQL query. No explanation. No markdown. No backticks. No preamble.
2. Write only SELECT statements. Never use DROP, DELETE, UPDATE, INSERT, or ALTER.
3. Use proper SQLite syntax (not MySQL or PostgreSQL).
4. Add LIMIT 100 unless the user explicitly asks for more rows.
5. Use table aliases for readability in JOINs.
6. For date filtering, use SQLite date functions: date(), strftime().
7. If the question is ambiguous, write the most reasonable interpretation.

USER QUESTION:
{question}

SQL QUERY (SELECT only, no explanation):"""

    try:
        result = llm.invoke(prompt)
    except Exception as exc:
        error = str(exc).lower()
        if "connection refused" in error or "connect" in error:
            raise ConnectionError(
                f"Cannot connect to Ollama at {settings.OLLAMA_BASE_URL}. "
                "Run: ollama serve"
            )
        raise RuntimeError(f"LLM error: {exc}")

    if not result or not result.strip():
        raise RuntimeError("LLM returned an empty response. Try rephrasing your question.")

    sql = clean_sql(result)

    if not sql:
        raise RuntimeError(
            f"Could not extract SQL from LLM response: '{result[:200]}'"
        )

    return sql


def explain_sql(sql: str) -> str:
    """
    Explain a SQL query in plain English for non-technical users.

    Args:
        sql: A SQL query string.

    Returns:
        A 2-3 sentence plain English explanation.
        e.g. "This query finds the top 5 products that generated the most revenue..."
    """
    llm = _get_llm(temperature=0.3)   # slightly creative for readable explanation

    prompt = f"""Explain this SQL query in plain English for a non-technical business user.

SQL QUERY:
{sql}

RULES:
- Write 2-3 sentences maximum.
- No technical jargon (no mention of JOINs, GROUP BY, etc.).
- Focus on what business question it answers and what data it returns.
- Start with "This query..." or "This finds..."

EXPLANATION:"""

    try:
        result = llm.invoke(prompt)
        return result.strip()
    except Exception as exc:
        return f"Could not generate explanation: {exc}"


def suggest_queries(table_names: list[str]) -> list[str]:
    """
    Generate example questions a user could ask about the given tables.
    Used to populate the hint chips in the React frontend.

    Args:
        table_names: List of table names in the database.

    Returns:
        List of 6 plain English question strings.
    """
    llm = _get_llm(temperature=0.7)   # more creative for variety

    tables_str = ", ".join(table_names)
    prompt = f"""You are helping a business analyst explore a database.

The database has these tables: {tables_str}

Generate exactly 6 short, useful questions a business user might ask about this data.
Format: one question per line, no numbering, no bullet points, no explanation.
Questions should be diverse — some aggregations, some filters, some trends.

QUESTIONS:"""

    try:
        result = llm.invoke(prompt).strip()
        lines  = [line.strip() for line in result.split("\n") if line.strip()]
        return lines[:6]
    except Exception:
        # Fallback static examples if LLM fails
        return [
            "Show me the top 10 products by price",
            "How many orders were placed this month?",
            "Which customers placed the most orders?",
            "What is the total revenue by category?",
            "Show me all pending orders",
            "What is the average order value?",
        ]
