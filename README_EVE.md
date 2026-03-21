# E.V.E - Enhanced Virtual Entity
## Guide de Lancement et d'Utilisation

---

## 🚀 Lancement de l'Application

### Option 1: Via l'URL de Prévisualisation (Actuel)
L'application est déjà déployée et accessible à:
```
https://eve-command-center.preview.emergentagent.com
```

### Option 2: Lancement Local (Après Export)

#### Prérequis
- Node.js v18+
- Python 3.11+
- MongoDB (local ou cloud)

#### Backend
```bash
cd backend

# Créer l'environnement virtuel
python -m venv venv
source venv/bin/activate  # Linux/Mac
# ou: venv\Scripts\activate  # Windows

# Installer les dépendances
pip install -r requirements.txt

# Configurer les variables d'environnement
cp .env.example .env
# Éditer .env avec vos clés:
# - MONGO_URL: URL MongoDB
# - EMERGENT_LLM_KEY: Clé pour LLM (Claude, GPT, Whisper, TTS)

# Lancer le serveur
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

#### Frontend
```bash
cd frontend

# Installer les dépendances
yarn install
# ou: npm install

# Configurer l'URL backend
echo "REACT_APP_BACKEND_URL=http://localhost:8001" > .env

# Lancer le frontend
yarn start
# ou: npm start
```

L'application sera accessible à: `http://localhost:3000`

---

## 🎮 Guide d'Utilisation

### Interface Principale

L'interface HUD se compose de:
- **Barre de statut** (haut): Logo E.V.E, indicateurs système, heure, session ID
- **Barre de modes** (sous le statut): 6 modes de fonctionnement
- **Panneau gauche**: Outils, Vision, Marchés, Code (onglets)
- **Centre**: Avatar holographique 3D
- **Panneau droit**: Sessions et Chat

### Les 6 Modes de Fonctionnement

1. **GÉNÉRAL** (Cyan) - Assistant polyvalent
2. **TRADING** (Vert) - Analyse des marchés financiers
3. **CHILL** (Rose) - Conversation détendue
4. **EXPERT** (Orange) - Réponses techniques approfondies
5. **DEV** (Lime) - Assistance programmation
6. **HACKER** (Rouge) - Cybersécurité (éducatif)

Cliquez sur un mode pour changer la personnalité d'E.V.E et la couleur de l'avatar.

### Chat avec E.V.E

1. Créez une nouvelle session (bouton + dans SESSIONS)
2. Tapez votre message dans le champ de saisie
3. Appuyez sur Entrée ou cliquez sur l'icône d'envoi

**Commandes spéciales:**
- `[search: votre recherche]` - Lance une recherche web DuckDuckGo

### Commandes Vocales 🎤

- **Bouton micro**: Cliquez pour enregistrer un message vocal
- **Icône haut-parleur**: Cliquez sur une réponse d'E.V.E pour l'écouter

### Vision Caméra 📷 (Onglet VISION)

1. Cliquez sur l'onglet VISION
2. Cliquez "ACTIVER CAMÉRA"
3. Autorisez l'accès à la webcam
4. Cliquez "ANALYSER" pour qu'E.V.E décrive ce qu'elle voit

### Marchés Crypto 📈 (Onglet MARCHÉS)

Affiche en temps réel:
- Top 8 cryptomonnaies par capitalisation
- Prix, variation 24h, market cap
- Données globales du marché
- Dominance BTC/ETH

Données via CoinGecko (rafraîchissement automatique toutes les 60s).

**Architecture extensible:** Voir `/app/backend/finance/README.md` pour ajouter d'autres providers (Yahoo Finance, Alpha Vantage, Binance, etc.).

### Sandbox Python 💻 (Onglet CODE)

1. Écrivez du code Python dans l'éditeur
2. Appuyez sur Ctrl+Enter ou cliquez "EXÉCUTER"
3. Voir le résultat en bas du panneau

**Modules disponibles:** math, random, json, datetime, re

**Exemples:** Cliquez sur "Exemples" pour charger des snippets.

### Contrôle Audio de l'Avatar

- Cliquez sur le bouton micro sous l'avatar pour activer la réactivité audio
- L'avatar réagit au son du microphone avec des ondulations

---

## 🔧 Configuration Avancée

### Clés API Requises

| Service | Variable | Description |
|---------|----------|-------------|
| LLM (Claude/GPT) | EMERGENT_LLM_KEY | Chat IA |
| Whisper (STT) | EMERGENT_LLM_KEY | Reconnaissance vocale |
| TTS | EMERGENT_LLM_KEY | Synthèse vocale |
| Vision (GPT-4o) | EMERGENT_LLM_KEY | Analyse d'image |
| CoinGecko | (gratuit) | Données crypto |

### Base de Données MongoDB

Collections utilisées:
- `sessions` - Sessions de chat
- `messages` - Historique des messages
- `status_checks` - Vérifications système

---

## 📡 Endpoints API

### Chat
- `POST /api/chat/sessions` - Créer session
- `GET /api/chat/sessions` - Lister sessions
- `POST /api/chat/send` - Envoyer message

### Voice
- `POST /api/voice/transcribe` - Speech-to-Text
- `POST /api/voice/synthesize` - Text-to-Speech

### Vision
- `POST /api/vision/analyze` - Analyser image

### Finance
- `GET /api/finance/crypto/top/{limit}` - Top cryptos
- `GET /api/finance/global` - Données globales

### Code
- `POST /api/code/execute` - Exécuter Python

---

## 🎨 Personnalisation

### Changer la voix TTS

Voix disponibles: `nova` (défaut), `shimmer`, `alloy`, `echo`, `fable`, `onyx`

Modifier dans `/app/frontend/src/hooks/useVoice.js`:
```javascript
voice.speak(text, 'shimmer')  // Changer 'nova' par une autre voix
```

### Modifier les prompts système

Éditer `/app/backend/tools.py` pour personnaliser les personnalités de chaque mode.

---

## ⚠️ Limitations

1. **Contrôle PC/Bluetooth**: Non disponible via navigateur web (limitations sandbox)
2. **Rate Limits API**: CoinGecko (gratuit) a des limites de requêtes
3. **Exécution de code**: Sandbox sécurisé, pas d'accès fichiers/réseau
4. **Vision**: Nécessite webcam et permissions navigateur

---

## 🆘 Dépannage

### L'avatar ne s'affiche pas
- Vérifiez que WebGL est activé dans votre navigateur
- Essayez un autre navigateur (Chrome recommandé)

### La voix ne fonctionne pas
- Autorisez l'accès au microphone dans les paramètres du navigateur
- Vérifiez que EMERGENT_LLM_KEY est configurée

### Les données crypto ne chargent pas
- L'API CoinGecko a un rate limit - attendez quelques secondes
- Les données sont mises en cache 60 secondes

---

**E.V.E v1.2.0** | Développé avec Emergent Labs
