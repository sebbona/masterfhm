@echo off
echo.
echo ========================================
echo    E.V.E - Lancement
echo ========================================
echo.

where python >nul 2>nul
if %errorlevel% neq 0 (
    echo ERREUR: Python non installe
    echo Telecharger: https://www.python.org/downloads/
    pause
    exit /b 1
)

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERREUR: Node.js non installe
    echo Telecharger: https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] Backend - Installation...
cd backend

if not exist venv (
    python -m venv venv
)

call venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install fastapi uvicorn motor python-dotenv pydantic httpx duckduckgo-search
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

if not exist .env (
    echo MONGO_URL=mongodb://localhost:27017> .env
    echo DB_NAME=eve_database>> .env
    echo CORS_ORIGINS=*>> .env
    echo EMERGENT_LLM_KEY=votre_cle_ici>> .env
)

cd ..

echo [2/4] Frontend - Installation...
cd frontend
if not exist node_modules (
    call npm install
)
echo REACT_APP_BACKEND_URL=http://localhost:8001>.env
cd ..

echo [3/4] Lancement Backend...
start cmd /k "cd backend && call venv\Scripts\activate.bat && uvicorn server:app --host 0.0.0.0 --port 8001 --reload"

timeout /t 5 /nobreak >nul

echo [4/4] Lancement Frontend...
start cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo Backend:  http://localhost:8001
echo Frontend: http://localhost:3000
echo ========================================
echo.

timeout /t 15 /nobreak >nul
start http://localhost:3000

pause
