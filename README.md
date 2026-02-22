# Six Brain MT4 Trading System

Système de trading AI avec 6 cerveaux connecté à MetaTrader 4.

## Structure du Projet

```
├── backend/                    # API FastAPI
│   ├── server.py              # Serveur principal
│   ├── brains/                # Système des 6 cerveaux
│   ├── strategies/            # 10 stratégies de trading
│   ├── services/              # Services (market data, sentiment)
│   ├── models/                # Modèles Pydantic
│   ├── socket_server/         # Serveur socket MT4
│   ├── mt4_ea/                # Expert Advisor MT4
│   └── requirements.txt
│
├── frontend/                   # Application React
│   ├── src/
│   │   ├── components/        # Composants UI
│   │   ├── services/          # API client
│   │   └── hooks/             # React hooks
│   └── package.json
```

## Prérequis

- Python 3.10+
- Node.js 18+
- MongoDB 6+
- MetaTrader 4

## Installation

### 1. Backend

```bash
cd backend

# Créer un environnement virtuel
python -m venv venv
source venv/bin/activate  # Linux/Mac
# ou
venv\Scripts\activate     # Windows

# Installer les dépendances
pip install -r requirements.txt

# Configurer l'environnement
cp .env.example .env
# Éditer .env avec vos paramètres:
# MONGO_URL="mongodb://localhost:27017"
# DB_NAME="sixbrain_trading"
# EMERGENT_LLM_KEY=votre_clé_claude  (optionnel pour sentiment AI)

# Lancer le serveur
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### 2. Frontend

```bash
cd frontend

# Installer les dépendances
yarn install

# Configurer l'environnement
# Éditer .env:
# REACT_APP_BACKEND_URL=http://localhost:8001

# Lancer l'application
yarn start
```

### 3. MetaTrader 4

1. Copier `backend/mt4_ea/SixBrainEA.mq4` dans:
   - Windows: `C:\Program Files\MetaTrader 4\MQL4\Experts\`
   
2. Ouvrir MetaTrader 4
3. Navigateur → Expert Advisors → SixBrainEA
4. Double-clic ou glisser sur un graphique
5. Configurer les paramètres:
   - ServerHost: `127.0.0.1`
   - ServerPort: `9999`
   - AutoTrade: `true`

## Fonctionnalités

### 6 Cerveaux AI
1. **Strategy Ensemble** - Combine 10 stratégies avec vote pondéré
2. **ML Predictor** - Prédictions machine learning
3. **Multi-Timeframe** - Analyse M5, M15, H1, H4, D1
4. **AI Sentiment** - Analyse sentiment avec Claude AI
5. **Pattern Recognition** - Détection de patterns graphiques
6. **Risk Manager** - Évaluation du risque

### 10 Stratégies de Trading
- RSI Divergence (Scalp)
- MACD Crossover (Day)
- Bollinger Bands Squeeze (Scalp)
- EMA 9/21 Crossover (Day)
- Fibonacci Retracement (Swing)
- Ichimoku Cloud (Swing)
- S/R Breakout (Day)
- Volume Profile VWAP (Scalp)
- Price Action Patterns (Day)
- Mean Reversion Z-Score (Scalp)

### Paires Supportées
EURUSD, GBPUSD, USDCHF, USDJPY, XAUUSD, BTCUSD

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| GET /api/health | Status du serveur |
| GET /api/brains | Status des 6 cerveaux |
| GET /api/signals | Signaux de trading |
| GET /api/strategies | Liste des stratégies |
| GET /api/market | Données de marché |
| GET /api/sentiment | Analyse sentiment |
| GET /api/performance | Performance trading |
| GET /api/settings/risk | Paramètres de risque |
| GET /api/trades | Historique des trades |

## Configuration du Risque

Dans le dashboard, onglet Settings:
- **Risk Per Trade**: % du compte par trade (défaut: 2%)
- **Max Daily Loss**: % perte max journalière (défaut: 5%)
- **Max Open Trades**: Nombre max de trades ouverts (défaut: 5)

## Ordre de Lancement

1. MongoDB: `mongod`
2. Backend: `uvicorn server:app --port 8001`
3. Frontend: `yarn start`
4. MetaTrader 4 avec EA activé

## Support

Pour les problèmes ou questions, vérifiez les logs:
- Backend: Terminal où uvicorn est lancé
- Frontend: Console du navigateur (F12)
- MT4: Journal de l'Expert Advisor

---
Six Brain AI Trading System v1.0
