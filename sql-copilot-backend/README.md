# SQL Copilot — Python Backend

Convert plain English questions into SQL queries using a local Ollama LLM.
Read-only queries only. 100% free — no API keys, no cloud services.

---

## File Structure

```
sql-copilot-backend/
│
├── main.py               ← FastAPI app — all 7 API routes
├── config.py             ← Reads .env — single source of truth for settings
├── schemas.py            ← Pydantic models for request/response validation
├── schema_reader.py      ← Reads DB structure → formats for LLM prompt
├── sql_chain.py          ← Calls Ollama: generate SQL + explain SQL
├── sql_validator.py      ← Blocks DROP/DELETE/UPDATE before execution
├── db_executor.py        ← Runs validated SQL, serialises results, CSV export
├── create_sample_db.py   ← Run once: creates demo SQLite database
│
├── requirements.txt      ← pip install -r requirements.txt
└── .env                  ← Configuration (no API keys needed)
```

---

## How Each File Connects

```
POST /query  (main.py)
      │
      ├── schema_reader.py   reads DB schema → injects into LLM prompt
      ├── sql_chain.py       calls Ollama → generates SQL string
      ├── sql_validator.py   checks SQL is safe (SELECT only)
      └── db_executor.py     runs SQL → returns columns + rows + chart hint
```

---

## API Endpoints

| Method | Path           | Description                                     |
| ------ | -------------- | ----------------------------------------------- |
| GET    | /              | Server status                                   |
| GET    | /health        | DB + Ollama status (used by React status badge) |
| GET    | /schema        | Full DB schema + row counts                     |
| GET    | /suggest       | LLM-generated example questions for hint chips  |
| POST   | /query         | Main: question → SQL → results                  |
| POST   | /query/explain | Explain a SQL query in plain English            |
| POST   | /export/csv    | Download query results as CSV                   |
| POST   | /reload-schema | Clear cached schema after DB changes            |

Interactive docs: http://localhost:8000/docs

---

## Setup & Run

### Step 1 — Pull Ollama models (if not already done)

```
ollama pull llama3.2:3b
```

### Step 2 — Create virtual environment

```
cd sql-copilot-backend
python -m venv venv

# Mac/Linux:
source venv/bin/activate

# Windows:
venv\Scripts\activate
```

### Step 3 — Install dependencies

```
pip install -r requirements.txt
```

### Step 4 — Create the sample database

```
python create_sample_db.py
```

Creates sample.db with:

- products (70 rows)
- customers (200 rows)
- orders (500 rows)

### Step 5 — Start Ollama (Terminal 1)

```
ollama serve
```

### Step 6 — Start FastAPI (Terminal 2)

```
uvicorn main:app --reload --port 8001
```

Note: Port 8001 avoids clashing with Voice RAG backend on port 8000.

### Step 7 — Test it

```
# Health check
curl http://localhost:8000/health

# Run a query
curl -X POST http://localhost:8000/query \
  -H "Content-Type: application/json" \
  -d "{\"question\": \"Show me top 5 products by price\"}"
```

---

## Connecting to a Real Database

Change DATABASE_URL in .env:

SQLite (default):

```
DATABASE_URL=sqlite:///./your_database.db
```

PostgreSQL:

```
DATABASE_URL=postgresql://username:password@localhost:5432/database_name
pip install psycopg2-binary
```

MySQL:

```
DATABASE_URL=mysql+pymysql://username:password@localhost:3306/database_name
pip install pymysql
```

---

## Changing the LLM Model

Edit .env:

```
LLM_MODEL=llama3.2:3b    # fastest (recommended for demos)
LLM_MODEL=mistral:7b     # better SQL quality, 8GB RAM
LLM_MODEL=llama3.1:8b    # best quality, 8GB RAM
```

Pull the model first: ollama pull mistral:7b

---

## Troubleshooting

| Problem                    | Fix                                                     |
| -------------------------- | ------------------------------------------------------- |
| "Cannot connect to Ollama" | Run: ollama serve in a separate terminal                |
| "no such table" error      | Run: python create_sample_db.py                         |
| Port 8001 in use           | Use: uvicorn main:app --port 8002                       |
| ModuleNotFoundError        | Run: pip install -r requirements.txt (with venv active) |
| LLM returns wrong SQL      | Try: ollama pull mistral:7b for better SQL quality      |
| Slow SQL generation        | Normal on CPU. llama3.2:3b takes 3-8s per query         |
