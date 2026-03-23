@echo off
chcp 65001 >nul 2>&1
echo.
echo ========================================
echo    E.V.E - Lancement v2.0
echo ========================================
echo.

REM Verifier Python
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo ERREUR: Python non installe
    echo Telecharger: https://www.python.org/downloads/
    pause
    exit /b 1
)

REM Verifier Node.js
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
    echo      Creation de l'environnement virtuel...
    python -m venv venv
)

call venv\Scripts\activate.bat
python -m pip install --upgrade pip --quiet
pip install fastapi uvicorn motor python-dotenv pydantic httpx duckduckgo-search --quiet
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --quiet

if not exist .env (
    echo      Creation du fichier .env...
    echo MONGO_URL=mongodb://localhost:27017> .env
    echo DB_NAME=eve_database>> .env
    echo CORS_ORIGINS=*>> .env
    echo EMERGENT_LLM_KEY=votre_cle_ici>> .env
    echo.
    echo [ATTENTION] Editez backend\.env et ajoutez votre EMERGENT_LLM_KEY
    echo             Obtenez votre cle sur: https://emergentagent.com
    echo.
)

cd ..

echo [2/4] Frontend - Installation...
cd frontend

REM Supprimer node_modules/.bin si probleme
if exist node_modules (
    echo      Verification des dependances...
    if not exist node_modules\.bin\react-scripts.cmd (
        echo      react-scripts manquant, reinstallation...
        rmdir /s /q node_modules 2>nul
    )
)

REM Installer les dependances si necessaire
if not exist node_modules (
    echo      Installation des packages Node.js (peut prendre quelques minutes)...
    call npm install --legacy-peer-deps
    if %errorlevel% neq 0 (
        echo ERREUR: npm install a echoue
        echo Essayez: npm cache clean --force
        pause
        exit /b 1
    )
)

REM Verifier que react-scripts est bien installe
if not exist node_modules\.bin\react-scripts.cmd (
    echo ERREUR: react-scripts non installe correctement
    echo Supprimez le dossier node_modules et relancez le script
    pause
    exit /b 1
)

echo REACT_APP_BACKEND_URL=http://localhost:8001> .env

cd ..

echo [3/4] Lancement Backend...
start "EVE-Backend" cmd /k "cd backend && call venv\Scripts\activate.bat && uvicorn server:app --host 0.0.0.0 --port 8001 --reload"

echo      Attente du demarrage du backend...
timeout /t 5 /nobreak >nul

echo [4/4] Lancement Frontend...
start "EVE-Frontend" cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo Backend:  http://localhost:8001
echo Frontend: http://localhost:3000
echo ========================================
echo.
echo L'interface s'ouvrira automatiquement.
echo.

timeout /t 15 /nobreak >nul
start http://localhost:3000

pause
