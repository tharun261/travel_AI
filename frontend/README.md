# TravelMate AI

## Run locally on Windows

Start the FastAPI backend in one PowerShell terminal:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

If the backend virtual environment has not been created yet:

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Start Ollama before using itinerary generation or the AI assistant. On Windows,
open the Ollama app; if its service is not running, start `ollama serve` in a
separate terminal. Install the configured model once with
`ollama pull qwen2.5:3b` and verify it appears in `ollama list`.

Start the Next.js app in another terminal:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000). The frontend uses
`http://127.0.0.1:8000` as its default backend URL. Set
`NEXT_PUBLIC_BACKEND_URL` in `frontend/.env.local` to override it.

## Accounts and language

Signing in is required to use the app. New accounts collect a name, place,
date of birth, gender, email or mobile number, and password. Sign-in uses only
the email or mobile number and password. Account records and hashed passwords
are stored in the backend SQLite database at `backend/travelmate.sqlite3` by
default; set `AUTH_DATABASE_PATH` to choose another location.

Choose English, Hindi, or Tamil in the account page. The selection is saved in
the browser and applied across the app. The Help page is available from the
main navigation and account page. Account pages contain no travel wallet or
payment features.

## Checks

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pytest -q

Set-Location ..\frontend
npm.cmd run lint
npm.cmd run build
```
