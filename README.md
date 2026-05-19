# Scola — School Management Platform

Two independent repositories:

- [`scola-api/`](./scola-api) — FastAPI + PostgreSQL + Redis + Celery backend
- [`scola-web/`](./scola-web) — Next.js 14 + Tailwind + shadcn/ui frontend

## End-to-end setup

### 1. Backend

```bash
cd scola-api
python -m venv .venv
. .venv/Scripts/activate           # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Make sure Postgres and Redis are running locally and DATABASE_URL/REDIS_URL match.
python -m seeds.seed               # creates schema + demo data
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (separate terminal)

```bash
cd scola-web
npm install
cp .env.example .env.local
npm run dev
```

Visit <http://localhost:3000>.

## Login credentials (after seeding)

Password for all accounts: `Demo@1234`.

| Role      | Email                          |
| --------- | ------------------------------ |
| DIRECTOR  | director@kigalibright.rw       |
| DOS       | dos@kigalibright.rw            |
| BURSAR    | bursar@kigalibright.rw         |
| TEACHER   | teacher@kigalibright.rw        |
| SECRETARY | secretary@kigalibright.rw      |
| ADMIN     | admin@kigalibright.rw          |
| PARENT    | parent@kigalibright.rw         |

Each role lands on its own dashboard (`/dashboard/director`, `/dashboard/dos`,
`/dashboard/bursar`, `/dashboard/teacher`, `/dashboard/secretary`, `/dashboard/parent`).
Theme + notification preferences are persisted in the database, not local
storage, so they follow the user across devices.
