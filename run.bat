@echo off
chcp 65001 >nul 2>&1
title E.V.E Launcher

echo.
echo ========================================
echo    E.V.E - Lancement v2.0
echo ========================================
echo.

pushd %~dp0
echo Dossier actuel: %CD%
echo.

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

echo [OK] Dossiers trouves

python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERREUR: Python non installe
    pause
    exit /b 1
)
echo [OK] Python installe

node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERREUR: Node.js non installe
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
    if %errorlevel% neq 0 (
        echo ERREUR: Echec creation venv
        pause
        exit /b 1
    )
)

echo      Activation venv...
call venv\Scripts\activate.bat

echo      Installation dependances Python (peut prendre 1-2 min)...
pip install fastapi uvicorn motor python-dotenv pydantic httpx duckduckgo-search
if %errorlevel% neq 0 (
    echo ERREUR: Echec installation pip
    pause
    exit /b 1
)

echo      Installation emergentintegrations...
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
if %errorlevel% neq 0 (
    echo AVERTISSEMENT: emergentintegrations non installe (optionnel)
)

echo [OK] Backend configure

if not exist ".env" (
    echo MONGO_URL=mongodb://localhost:27017> .env
    echo DB_NAME=eve_database>> .env
    echo CORS_ORIGINS=*>> .env
    echo EMERGENT_LLM_KEY=VOTRE_CLE_ICI>> .env
    echo [!] Fichier .env cree - editez-le avec votre cle API
)

cd ..

REM === FRONTEND ===
echo.
echo [2/4] Configuration Frontend...
cd frontend

echo      Verification node_modules...
if not exist "node_modules" (
    echo      Installation npm (peut prendre 2-5 min)...
    call npm install --legacy-peer-deps
    if %errorlevel% neq 0 (
        echo ERREUR: npm install a echoue
        echo Essayez manuellement: cd frontend ^&^& npm install --legacy-peer-deps
        pause
        exit /b 1
    )
)

echo REACT_APP_BACKEND_URL=http://localhost:8001> .env
echo [OK] Frontend configure

cd ..

echo.
echo ========================================
echo   PRET A LANCER
echo ========================================
echo.
echo Appuyez sur une touche pour demarrer les serveurs...
pause

REM === LANCEMENT ===
echo.
echo [3/4] Demarrage Backend...
start "Backend-EVE" cmd /k "cd /d %CD%\backend && call venv\Scripts\activate.bat && echo === BACKEND DEMARRE === && uvicorn server:app --host 0.0.0.0 --port 8001 --reload"

echo      Attente 5 secondes...
timeout /t 5 /nobreak >nul

echo [4/4] Demarrage Frontend...
start "Frontend-EVE" cmd /k "cd /d %CD%\frontend && echo === FRONTEND DEMARRE === && npm start"

echo.
echo ========================================
echo   SERVEURS LANCES!
echo ========================================
echo.
echo   Backend:  http://localhost:8001
echo   Frontend: http://localhost:3000
echo.
echo   Attendez que le navigateur s'ouvre...
echo   (ou ouvrez http://localhost:3000 manuellement)
echo.
echo   Pour arreter: fermez les fenetres Backend et Frontend
echo.
pause
