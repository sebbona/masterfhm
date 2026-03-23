@echo off
chcp 65001 >nul 2>&1
title E.V.E Launcher

echo.
echo ========================================
echo    E.V.E - Lancement v2.0
echo ========================================
echo.

REM Se placer dans le repertoire du script
pushd %~dp0
echo Dossier actuel: %CD%
echo.

REM Verifier que les dossiers existent
if not exist "backend" (
    echo ERREUR: Dossier 'backend' introuvable!
    echo.
    echo Assurez-vous que:
    echo  1. Vous avez extrait TOUT le projet
    echo  2. Le dossier ne contient pas de caracteres speciaux
    echo  3. Renommez le dossier en quelque chose de simple comme C:\EVE
    echo.
    pause
    exit /b 1
)

if not exist "frontend" (
    echo ERREUR: Dossier 'frontend' introuvable!
    pause
    exit /b 1
)

echo [OK] Dossiers backend et frontend trouves
echo.

REM Verifier Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERREUR: Python non installe
    echo Telecharger: https://www.python.org/downloads/
    pause
    exit /b 1
)
echo [OK] Python installe

REM Verifier Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERREUR: Node.js non installe
    echo Telecharger: https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js installe
echo.

REM === BACKEND ===
echo [1/4] Configuration Backend...
cd backend

if not exist "venv" (
    echo      Creation environnement virtuel Python...
    python -m venv venv
)

call venv\Scripts\activate.bat

echo      Installation dependances Python...
pip install fastapi uvicorn motor python-dotenv pydantic httpx duckduckgo-search -q
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ -q

if not exist ".env" (
    echo MONGO_URL=mongodb://localhost:27017> .env
    echo DB_NAME=eve_database>> .env
    echo CORS_ORIGINS=*>> .env
    echo EMERGENT_LLM_KEY=VOTRE_CLE_ICI>> .env
    echo.
    echo [!] IMPORTANT: Editez backend\.env avec votre EMERGENT_LLM_KEY
    echo.
)

cd ..

REM === FRONTEND ===
echo [2/4] Configuration Frontend...
cd frontend

if not exist "node_modules" (
    echo      Installation packages npm (patientez...)...
    call npm install --legacy-peer-deps
)

echo REACT_APP_BACKEND_URL=http://localhost:8001> .env

cd ..

REM === LANCEMENT ===
echo.
echo [3/4] Demarrage Backend sur port 8001...
start "Backend-EVE" cmd /c "cd /d %CD%\backend && call venv\Scripts\activate.bat && uvicorn server:app --host 0.0.0.0 --port 8001 --reload"

timeout /t 5 /nobreak >nul

echo [4/4] Demarrage Frontend sur port 3000...
start "Frontend-EVE" cmd /c "cd /d %CD%\frontend && npm start"

echo.
echo ========================================
echo   LANCEMENT TERMINE!
echo ========================================
echo.
echo   Backend:  http://localhost:8001
echo   Frontend: http://localhost:3000
echo.
echo   Le navigateur va s'ouvrir dans 15 secondes...
echo.

timeout /t 15 /nobreak

start http://localhost:3000

echo Appuyez sur une touche pour fermer cette fenetre...
pause >nul
