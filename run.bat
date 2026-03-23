@echo off
chcp 65001 >nul 2>&1
title E.V.E Launcher v2.0

echo.
echo ========================================
echo    E.V.E - Lancement v2.0
echo ========================================
echo.

REM Se placer dans le repertoire du script
pushd %~dp0
echo Dossier: %CD%
echo.

REM Verifier les dossiers
if not exist "backend" (
    echo ERREUR: Dossier 'backend' introuvable!
    pause
    exit /b 1
)
if not exist "frontend" (
    echo ERREUR: Dossier 'frontend' introuvable!
    pause
    exit /b 1
)

REM Verifier Python et Node
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERREUR: Python non installe - https://www.python.org/downloads/
    pause
    exit /b 1
)
echo [OK] Python

node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERREUR: Node.js non installe - https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js
echo.

REM ========== BACKEND ==========
echo [1/5] Configuration Backend...
cd backend

if not exist "venv" (
    echo      Creation environnement virtuel...
    python -m venv venv
)

call venv\Scripts\activate.bat

echo      Installation dependances...
pip install fastapi uvicorn motor python-dotenv pydantic httpx duckduckgo-search python-multipart -q
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ -q 2>nul

if not exist ".env" (
    (
        echo MONGO_URL=mongodb://localhost:27017
        echo DB_NAME=eve_database
        echo CORS_ORIGINS=*
        echo EMERGENT_LLM_KEY=VOTRE_CLE_ICI
    ) > .env
    echo      [!] Editez backend\.env avec votre EMERGENT_LLM_KEY
)

echo [OK] Backend configure
cd ..

REM ========== FRONTEND ==========
echo.
echo [2/5] Configuration Frontend...
cd frontend

REM Creer .env avec port 8005
(
    echo FAST_REFRESH=false
    echo REACT_APP_BACKEND_URL=http://localhost:8005
    echo GENERATE_SOURCEMAP=false
    echo SKIP_PREFLIGHT_CHECK=true
) > .env

if not exist "node_modules" (
    echo      Installation npm (2-5 min)...
    call npm install --legacy-peer-deps
    if %errorlevel% neq 0 (
        echo ERREUR: npm install a echoue
        pause
        exit /b 1
    )
)

REM Installer serve globalement si necessaire
call npm list -g serve >nul 2>&1
if %errorlevel% neq 0 (
    echo      Installation de serve...
    call npm install -g serve
)

echo [OK] Frontend configure
cd ..

REM ========== BUILD FRONTEND ==========
echo.
echo [3/5] Build Frontend (peut prendre 1-2 min)...
cd frontend
call npm run build
if %errorlevel% neq 0 (
    echo ERREUR: Build a echoue
    pause
    exit /b 1
)
echo [OK] Build termine
cd ..

REM ========== LANCEMENT ==========
echo.
echo [4/5] Demarrage Backend (port 8005)...
start "EVE-Backend" cmd /k "cd /d %CD%\backend && call venv\Scripts\activate.bat && echo. && echo === BACKEND E.V.E === && echo http://localhost:8005 && echo. && uvicorn server:app --host 0.0.0.0 --port 8005 --reload"

echo      Attente 5 secondes...
timeout /t 5 /nobreak >nul

echo [5/5] Demarrage Frontend (port 3000)...
start "EVE-Frontend" cmd /k "cd /d %CD%\frontend && echo. && echo === FRONTEND E.V.E === && echo http://localhost:3000 && echo. && npx serve -s build -l 3000"

echo.
echo ========================================
echo   E.V.E EST PRET!
echo ========================================
echo.
echo   Backend:  http://localhost:8005
echo   Frontend: http://localhost:3000
echo.
echo   Ouverture du navigateur dans 10 sec...
echo.

timeout /t 10 /nobreak >nul
start http://localhost:3000

echo.
echo Pour arreter: fermez les fenetres Backend et Frontend
echo.
pause
