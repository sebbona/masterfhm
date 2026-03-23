@echo off
chcp 65001 >nul 2>&1
title E.V.E - DEBUG MODE

echo.
echo ========================================
echo    E.V.E - DEBUG MODE
echo ========================================
echo.

cd /d "%~dp0"
echo Dossier: %CD%
echo.

if not exist "backend" (
    echo ERREUR: backend introuvable
    goto :fin
)
if not exist "frontend" (
    echo ERREUR: frontend introuvable
    goto :fin
)

echo [OK] Dossiers trouves
echo.

REM ===== BACKEND =====
echo === BACKEND ===
cd backend

if not exist "venv" (
    echo Creation venv...
    python -m venv venv
)

call venv\Scripts\activate.bat
echo Venv active

echo Installation pip...
pip install fastapi uvicorn motor python-dotenv pydantic httpx python-multipart -q
echo [OK] Pip installe

cd ..

REM ===== FRONTEND =====
echo.
echo === FRONTEND ===
cd frontend

echo Creation .env...
(
    echo FAST_REFRESH=false
    echo REACT_APP_BACKEND_URL=http://localhost:8005
    echo GENERATE_SOURCEMAP=false
    echo SKIP_PREFLIGHT_CHECK=true
) > .env
echo [OK] .env cree

if not exist "node_modules" (
    echo Installation npm...
    call npm install --legacy-peer-deps
    echo Resultat npm: %errorlevel%
)

echo.
echo === BUILD ===
call npm run build
echo Resultat build: %errorlevel%

cd ..

:fin
echo.
echo ========================================
echo   FIN - Appuyez sur une touche
echo ========================================
pause
