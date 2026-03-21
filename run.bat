@echo off
chcp 65001 >nul
REM ============================================================
REM E.V.E - Script de Lancement Windows
REM ============================================================

echo.
echo  E.V.E - Enhanced Virtual Entity v1.2.0
echo  ======================================
echo.

REM Vérifier si Python est installé
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Python n'est pas installe ou pas dans le PATH
    echo Telechargez Python 3.11+ depuis: https://www.python.org/downloads/
    pause
    exit /b 1
)

REM Vérifier si Node.js est installé
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Node.js n'est pas installe ou pas dans le PATH
    echo Telechargez Node.js 18+ depuis: https://nodejs.org/
    pause
    exit /b 1
)

echo [INFO] Verifiez que MongoDB est lance (local ou cloud)
echo.

REM ============================================================
REM Configuration
REM ============================================================

set BACKEND_PORT=8001
set FRONTEND_PORT=3000

REM ============================================================
REM Installation Backend
REM ============================================================

echo [1/4] Installation des dependances Backend...
cd backend

if not exist "venv" (
    echo      Creation de l'environnement virtuel...
    python -m venv venv
)

call venv\Scripts\activate.bat

echo      Mise a jour de pip...
python -m pip install --upgrade pip --quiet

echo      Installation des packages Python...
pip install fastapi uvicorn motor python-dotenv pydantic httpx duckduckgo-search --quiet
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --quiet

REM Vérifier le fichier .env
if not exist ".env" (
    echo      Creation du fichier .env...
    echo MONGO_URL="mongodb://localhost:27017"> .env
    echo DB_NAME="eve_database">> .env
    echo CORS_ORIGINS="*">> .env
    echo EMERGENT_LLM_KEY=votre_cle_ici>> .env
    echo.
    echo [ATTENTION] Editez backend\.env et ajoutez votre EMERGENT_LLM_KEY
    echo.
)

cd ..

REM ============================================================
REM Installation Frontend
REM ============================================================

echo [2/4] Installation des dependances Frontend...
cd frontend

if not exist "node_modules" (
    echo      Installation des packages Node.js...
    call npm install
)

REM Configurer l'URL backend
echo REACT_APP_BACKEND_URL=http://localhost:%BACKEND_PORT%> .env

cd ..

REM ============================================================
REM Lancement
REM ============================================================

echo [3/4] Lancement du Backend sur le port %BACKEND_PORT%...
start "" cmd /k "cd /d %~dp0backend && call venv\Scripts\activate.bat && uvicorn server:app --host 0.0.0.0 --port %BACKEND_PORT% --reload"

echo      Attente du demarrage du backend (5 secondes)...
timeout /t 5 /nobreak >nul

echo [4/4] Lancement du Frontend sur le port %FRONTEND_PORT%...
start "" cmd /k "cd /d %~dp0frontend && npm start"

echo.
echo ============================================================
echo  E.V.E demarre!
echo ============================================================
echo.
echo  Backend:  http://localhost:%BACKEND_PORT%
echo  Frontend: http://localhost:%FRONTEND_PORT%
echo.
echo  Le navigateur s'ouvrira dans 15 secondes...
echo  Pour arreter: fermez les fenetres de terminal
echo ============================================================
echo.

timeout /t 15 /nobreak >nul
start http://localhost:%FRONTEND_PORT%

pause
