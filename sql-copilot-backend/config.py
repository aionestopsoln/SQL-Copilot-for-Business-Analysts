"""
config.py
---------
Single source of truth for all application settings.
Reads from .env via python-dotenv.
Every other module imports `settings` from here — never reads .env directly.

Usage:
    from config import settings
    print(settings.LLM_MODEL)
    print(settings.DATABASE_URL)
"""

import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Typed application settings loaded from .env on startup."""

    # ── Ollama ────────────────────────────────────────────────────────────
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    LLM_MODEL:       str = os.getenv("LLM_MODEL",       "phi3:mini")

    # ── Database ───────────────────────────────────────────────────────────
    # SQLite by default. Change to PostgreSQL/MySQL URL for production.
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./sample.db")
    MAX_ROWS:     int = int(os.getenv("MAX_ROWS", "500"))

    # ── CORS ───────────────────────────────────────────────────────────────
    ALLOWED_ORIGIN: str = os.getenv("ALLOWED_ORIGIN", "*")

    # ── LLM generation params ──────────────────────────────────────────────
    # temperature=0 → deterministic SQL output (we want exact SQL, not creative text)
    LLM_TEMPERATURE: float = 0.0
    LLM_MAX_TOKENS:  int   = 400    # SQL queries can be longer than chat replies

    # ── SQL safety ─────────────────────────────────────────────────────────
    # Blocked SQL keywords — any query containing these is rejected before execution
    BLOCKED_KEYWORDS: list = [
        "drop", "delete", "update", "insert",
        "alter", "truncate", "create", "replace",
        "merge", "exec", "execute", "pragma",
    ]

    def __repr__(self):
        return (
            f"Settings(model={self.LLM_MODEL}, "
            f"db={self.DATABASE_URL}, "
            f"max_rows={self.MAX_ROWS})"
        )


# Single shared instance — import this everywhere
settings = Settings()
