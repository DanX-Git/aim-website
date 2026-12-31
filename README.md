# AIM
Turn Raw Data Into Intelligent Decisions. (Milestone 2: accounts and saved datasets)

## Run
    cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload
    cd frontend && npm install && npm run dev
Open http://localhost:5173. API docs: http://localhost:8000/docs
Tests: `cd backend && python -m pytest`

## Configuration
See `.env.example`. The app reads environment variables, not a .env file.

## Aimy chat
Set `AI_API_KEY` and restart the backend so Aimy can answer any question. Without it, Aimy only explains the data and answers site questions.
Chat needs a login and is limited to 15 messages a minute per account. There is no spending cap: set one in your provider account.

## Limits
No settings page, pie/scatter/histogram charts, date or category filters, automated PDF report
(charts print via the browser), frontend tests, migrations, deployment setup or screenshots.
SQLite tested only. Token is in localStorage. SQL has a 3 s limit but no hard memory cap.
