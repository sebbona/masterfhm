# 🚀 E.V.E - Guide de Lancement Complet

## Prérequis

Avant de lancer E.V.E, assurez-vous d'avoir installé:

| Logiciel | Version | Lien de téléchargement |
|----------|---------|------------------------|
| Python | 3.11+ | https://www.python.org/downloads/ |
| Node.js | 18+ | https://nodejs.org/ |
| MongoDB | 6+ | https://www.mongodb.com/try/download/community |

---

## 🖥️ Windows - Lancement Automatique

### Option 1: Double-clic (recommandé)

1. **Téléchargez le projet** depuis GitHub ou exportez depuis Emergent
2. **Double-cliquez sur `run.bat`**
3. **Attendez** que les deux fenêtres de terminal s'ouvrent
4. **Le navigateur s'ouvrira** automatiquement sur http://localhost:3000

### Option 2: Ligne de commande

```cmd
cd chemin\vers\eve
run.bat
```

---

## 🐧 Linux / 🍎 Mac - Lancement Automatique

### Option 1: Script (recommandé)

```bash
cd /chemin/vers/eve
chmod +x run.sh
./run.sh
```

### Option 2: Avec bash

```bash
bash run.sh
```

---

## 🔧 Lancement Manuel (Toutes Plateformes)

Si les scripts automatiques ne fonctionnent pas, suivez ces étapes:

### Terminal 1 - Backend

```bash
# Aller dans le dossier backend
cd backend

# Créer l'environnement virtuel (première fois uniquement)
python -m venv venv

# Activer l'environnement
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Installer les dépendances (IMPORTANT: utilisez cette commande exacte)
pip install -r requirements.txt --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

# Lancer le serveur
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Terminal 2 - Frontend

```bash
# Aller dans le dossier frontend
cd frontend

# Installer les dépendances (première fois uniquement)
npm install

# Configurer l'URL du backend
echo "REACT_APP_BACKEND_URL=http://localhost:8001" > .env

# Lancer le frontend
npm start
```

### Terminal 3 - MongoDB (si local)

```bash
# Windows (si installé comme service, déjà lancé)
# Linux/Mac:
mongod --dbpath /chemin/vers/data/db
```

---

## ⚙️ Configuration

### Fichier `backend/.env`

```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="eve_database"
CORS_ORIGINS="*"
EMERGENT_LLM_KEY=sk-emergent-VOTRE_CLE_ICI
```

**Important:** Remplacez `EMERGENT_LLM_KEY` par votre clé Emergent pour activer:
- Chat IA (Claude Sonnet)
- Reconnaissance vocale (Whisper)
- Synthèse vocale (TTS)
- Vision (GPT-4o)

### Fichier `frontend/.env`

```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

---

## 🌐 URLs d'Accès

| Service | URL | Description |
|---------|-----|-------------|
| Frontend | http://localhost:3000 | Interface E.V.E |
| Backend API | http://localhost:8001/api | API REST |
| API Docs | http://localhost:8001/docs | Documentation Swagger |

---

## 🛑 Arrêter E.V.E

### Windows
- Fermez les deux fenêtres de terminal (Backend et Frontend)
- Ou appuyez sur `Ctrl+C` dans chaque fenêtre

### Linux/Mac
- Appuyez sur `Ctrl+C` dans le terminal où `run.sh` est lancé

---

## 🐛 Dépannage

### Le backend ne démarre pas

```bash
# Vérifier les logs
cd backend
source venv/bin/activate  # ou venv\Scripts\activate sur Windows
python -c "import server"  # Voir les erreurs d'import
```

### MongoDB non connecté

```bash
# Vérifier si MongoDB tourne
mongosh  # ou mongo
# Si erreur: démarrez MongoDB ou utilisez MongoDB Atlas (cloud)
```

### Le frontend affiche une page blanche

1. Ouvrez la console du navigateur (F12)
2. Vérifiez les erreurs réseau
3. Assurez-vous que le backend tourne sur le port 8001

### Erreur CORS

Vérifiez que `CORS_ORIGINS="*"` est dans `backend/.env`

### La voix/vision ne fonctionne pas

1. Vérifiez que `EMERGENT_LLM_KEY` est configurée
2. Autorisez l'accès au microphone/caméra dans le navigateur

---

## 📁 Structure du Projet

```
eve/
├── run.bat              # Script lancement Windows
├── run.sh               # Script lancement Linux/Mac
├── README_EVE.md        # Guide utilisateur
├── LANCEMENT.md         # Ce fichier
│
├── backend/
│   ├── server.py        # Serveur FastAPI
│   ├── requirements.txt # Dépendances Python
│   ├── .env             # Configuration (à créer)
│   ├── routes/          # Routes API
│   ├── finance/         # Module finance extensible
│   └── venv/            # Environnement virtuel (créé au lancement)
│
└── frontend/
    ├── package.json     # Dépendances Node.js
    ├── .env             # Configuration (créé automatiquement)
    ├── src/
    │   ├── App.js       # Interface principale
    │   ├── components/  # Composants React
    │   └── services/    # Services API
    └── node_modules/    # Modules Node (créé au lancement)
```

---

## 🔑 Obtenir une Clé Emergent LLM

1. Allez sur [Emergent Platform](https://emergentagent.com)
2. Connectez-vous à votre compte
3. Naviguez vers **Profile → Universal Key**
4. Copiez votre clé `sk-emergent-...`
5. Collez-la dans `backend/.env`

---

## ✨ C'est parti !

Une fois lancé, E.V.E vous accueillera avec son avatar holographique. Profitez de:
- 💬 Chat IA avec mémoire
- 🎤 Commandes vocales
- 📷 Vision caméra
- 📈 Données crypto en temps réel
- 💻 Sandbox Python
- 🎨 6 modes de personnalité

**Bon chat avec E.V.E !** 🤖
