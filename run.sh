#!/bin/bash
# ============================================================
# E.V.E - Script de Lancement Linux/Mac
# ============================================================

echo ""
echo "  ███████╗   ██╗   ██╗   ███████╗"
echo "  ██╔════╝   ██║   ██║   ██╔════╝"
echo "  █████╗     ██║   ██║   █████╗  "
echo "  ██╔══╝     ╚██╗ ██╔╝   ██╔══╝  "
echo "  ███████╗██╗ ╚████╔╝ ██╗███████╗"
echo "  ╚══════╝╚═╝  ╚═══╝  ╚═╝╚══════╝"
echo ""
echo "  Enhanced Virtual Entity v1.2.0"
echo "  ================================"
echo ""

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Vérifier Python
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}[ERREUR] Python 3 n'est pas installé${NC}"
    echo "Installez Python 3.11+ : https://www.python.org/downloads/"
    exit 1
fi

# Vérifier Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}[ERREUR] Node.js n'est pas installé${NC}"
    echo "Installez Node.js 18+ : https://nodejs.org/"
    exit 1
fi

echo -e "${YELLOW}[INFO] Vérifiez que MongoDB est lancé (local ou cloud)${NC}"
echo ""

# ============================================================
# Configuration
# ============================================================

BACKEND_PORT=8001
FRONTEND_PORT=3000
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ============================================================
# Installation Backend
# ============================================================

echo -e "${GREEN}[1/4] Installation des dépendances Backend...${NC}"
cd "$SCRIPT_DIR/backend"

if [ ! -d "venv" ]; then
    echo "     Création de l'environnement virtuel..."
    python3 -m venv venv
fi

source venv/bin/activate

echo "     Mise à jour de pip..."
pip install --upgrade pip --quiet

echo "     Installation des packages Python..."
# Installation avec l'URL spéciale pour emergentintegrations
pip install -r requirements.txt --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --quiet 2>/dev/null

if [ $? -ne 0 ]; then
    echo -e "${YELLOW}     Certains packages n'ont pas pu être installés. Installation manuelle...${NC}"
    pip install fastapi uvicorn motor python-dotenv pydantic httpx duckduckgo_search --quiet
    pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/ --quiet
fi

# Vérifier le fichier .env
if [ ! -f ".env" ]; then
    echo "     Création du fichier .env..."
    cat > .env << EOF
MONGO_URL="mongodb://localhost:27017"
DB_NAME="eve_database"
CORS_ORIGINS="*"
EMERGENT_LLM_KEY=votre_cle_ici
EOF
    echo ""
    echo -e "${YELLOW}[ATTENTION] Éditez backend/.env et ajoutez votre EMERGENT_LLM_KEY${NC}"
    echo -e "${YELLOW}            Obtenez votre clé sur: https://emergentagent.com (Profile → Universal Key)${NC}"
    echo ""
fi

cd "$SCRIPT_DIR"

# ============================================================
# Installation Frontend
# ============================================================

echo -e "${GREEN}[2/4] Installation des dépendances Frontend...${NC}"
cd "$SCRIPT_DIR/frontend"

if [ ! -d "node_modules" ]; then
    echo "     Installation des packages Node.js..."
    npm install --silent
fi

# Configurer l'URL backend
echo "REACT_APP_BACKEND_URL=http://localhost:$BACKEND_PORT" > .env

cd "$SCRIPT_DIR"

# ============================================================
# Lancement
# ============================================================

echo -e "${GREEN}[3/4] Lancement du Backend sur le port $BACKEND_PORT...${NC}"

# Lancer le backend en arrière-plan
cd "$SCRIPT_DIR/backend"
source venv/bin/activate
uvicorn server:app --host 0.0.0.0 --port $BACKEND_PORT --reload &
BACKEND_PID=$!

echo "     Attente du démarrage du backend..."
sleep 5

echo -e "${GREEN}[4/4] Lancement du Frontend sur le port $FRONTEND_PORT...${NC}"

# Lancer le frontend en arrière-plan
cd "$SCRIPT_DIR/frontend"
npm start &
FRONTEND_PID=$!

echo ""
echo "============================================================"
echo -e "${GREEN} E.V.E est en cours de démarrage!${NC}"
echo "============================================================"
echo ""
echo "  Backend:  http://localhost:$BACKEND_PORT"
echo "  Frontend: http://localhost:$FRONTEND_PORT"
echo ""
echo "  L'interface s'ouvrira automatiquement dans votre navigateur."
echo ""
echo "  Pour arrêter: Ctrl+C"
echo "============================================================"
echo ""

# Ouvrir le navigateur
sleep 8
if command -v xdg-open &> /dev/null; then
    xdg-open "http://localhost:$FRONTEND_PORT"
elif command -v open &> /dev/null; then
    open "http://localhost:$FRONTEND_PORT"
fi

# Fonction pour arrêter proprement
cleanup() {
    echo ""
    echo "Arrêt de E.V.E..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    exit 0
}

trap cleanup SIGINT SIGTERM

# Attendre
wait
