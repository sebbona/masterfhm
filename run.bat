@echo off
chcp 65001 >nul 2>&1
echo.
echo ========================================
echo    E.V.E - Lancement v2.0
echo ========================================
echo.

REM Se placer dans le repertoire du script
cd /d "%~dp0"
echo Repertoire: %cd%
echo.

REM Verifier que les dossiers existent
if not exist backend (
    echo ERREUR: Dossier 'backend' introuvable!
    echo Assurez-vous d'avoir extrait tout le projet.
    pause
    exit /b 1
)

if not exist frontend (
    echo ERREUR: Dossier 'frontend' introuvable!
    echo Assurez-vous d'avoir extrait tout le projet.
    pause
    exit /b 1
)

REM Verifier Python
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo ERREUR: Python non installe
    echo Telecharger: https://www.python.org/downloads/
    pause
    exit /b 1
)
echo [OK] Python trouve

REM Verifier Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERREUR: Node.js non installe
    echo Telecharger: https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js trouve
echo.

echo [1/4] Backend - Installation...
cd backend

if not exist venv (
    echo      Creation de l'environnement virtuel...
    python -m venv venv
    if %errorlevel% neq 0 (
        echo ERREUR: Impossible de creer l'environnement virtuel
        pause
        exit /b 1
    )
)

echo      Activation de l'environnement virtuel...
call venv\Scripts\activate.bat

echo      Installation des dependances Python...
python -m pip install --upgrade pip --quiet
pip install fastapi uvicorn motor python-dotenv pydantic httpx duckduckgo-search --quiet
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --quiet

if not exist .env (
    echo      Creation du fichier .env...
    (
        echo MONGO_URL=mongodb://localhost:27017
        echo DB_NAME=eve_database
        echo CORS_ORIGINS=*
        echo EMERGENT_LLM_KEY=votre_cle_ici
    ) > .env
    echo.
    echo [ATTENTION] Editez backend\.env et ajoutez votre EMERGENT_LLM_KEY
    echo             Obtenez votre cle sur: https://emergentagent.com
    echo.
)

cd ..

echo [2/4] Frontend - Installation...
cd frontend

if not exist node_modules (
    echo      Installation des packages Node.js (peut prendre quelques minutes)...
    call npm install --legacy-peer-deps
    if %errorlevel% neq 0 (
        echo ERREUR: npm install a echoue
        echo Essayez: npm cache clean --force puis relancez
        cd ..
        pause
        exit /b 1
    )
)

echo REACT_APP_BACKEND_URL=http://localhost:8001> .env

cd ..

echo.
echo [3/4] Lancement Backend...
start "EVE-Backend" cmd /k "cd /d "%~dp0backend" && call venv\Scripts\activate.bat && echo Backend demarre sur http://localhost:8001 && uvicorn server:app --host 0.0.0.0 --port 8001 --reload"

echo      Attente du demarrage du backend (5 sec)...
timeout /t 5 /nobreak >nul

echo [4/4] Lancement Frontend...
start "EVE-Frontend" cmd /k "cd /d "%~dp0frontend" && echo Frontend demarre sur http://localhost:3000 && npm start"

echo.
echo ========================================
echo Backend:  http://localhost:8001
echo Frontend: http://localhost:3000
echo ========================================
echo.
echo Deux fenetres se sont ouvertes.
echo L'interface s'ouvrira dans votre navigateur.
echo.
echo Appuyez sur une touche pour ouvrir le navigateur...
pause >nul

start http://localhost:3000

echo.
echo Pour arreter: fermez les deux fenetres de terminal.
pause
