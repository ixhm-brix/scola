# Scola API

School management backend for **Scola**. Built with FastAPI, async SQLAlchemy, PostgreSQL, Redis, and Celery.

## Stack

- Python 3.11
- FastAPI (async)
- SQLAlchemy 2.0 async ORM
- PostgreSQL (asyncpg)
- Alembic migrations
- Redis (refresh tokens + blacklist + Celery broker)
- Celery (background jobs)
- JWT auth (bcrypt-hashed passwords)
- Pydantic v2

## Quick start

```bash
# 1. Install dependencies
python -m venv .venv
. .venv/Scripts/activate    # Windows PowerShell:  .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# 2. Copy env
cp .env.example .env
# Edit DATABASE_URL, REDIS_URL, SECRET_KEY as needed

# 3. Create the database schema + seed demo data
python -m seeds.seed

# 4. Run the API
uvicorn app.main:app --reload --port 8000

# 5. (Optional) Run the Celery worker in another shell
celery -A app.workers.celery_app.celery_app worker --loglevel=info
```

Swagger UI: <http://localhost:8000/docs>

## Demo credentials (after seeding)

All accounts use password `Demo@1234`:

| Role     | Email                          |
| -------- | ------------------------------ |
| DIRECTOR  | director@kigalibright.rw      |
| DOS       | dos@kigalibright.rw           |
| BURSAR    | bursar@kigalibright.rw        |
| TEACHER   | teacher@kigalibright.rw       |
| SECRETARY | secretary@kigalibright.rw     |
| ADMIN     | admin@kigalibright.rw         |
| PARENT    | parent@kigalibright.rw        |

## API conventions

- All routes are versioned under `/api/v1/`.
- List endpoints support `?page=1&limit=20` and return `{ data, total, page, limit, pages }`.
- Errors are returned as `{ "detail": "...", "code": "..." }`.
- CORS is open to `http://localhost:3000` by default (configure with `CORS_ORIGINS`).

## Alembic

To produce a real migration off the current models:

```bash
alembic revision --autogenerate -m "init"
alembic upgrade head
```

The seed script also creates the schema directly via `Base.metadata.create_all` for convenience.
