@echo off
cd /d "e:\House price prediction"
call venv\Scripts\activate
python -m uvicorn backend.main:app --port 8000
