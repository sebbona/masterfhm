# Guide: Ajouter un Nouveau Provider Finance

Ce guide explique comment ajouter de nouvelles sources de données financières à E.V.E.

---

## Architecture

```
/app/backend/finance/
├── __init__.py          # Registry des providers
├── base.py              # Classe de base abstraite
├── coingecko.py         # ✅ Actif - Crypto (gratuit)
├── yahoo_finance.py     # 📦 Template - Actions/Crypto
├── alpha_vantage.py     # 📦 Template - Actions/Crypto (clé gratuite)
└── [nouveau_provider].py  # 🆕 Votre provider
```

---

## Étape 1: Créer le fichier provider

Créez un nouveau fichier dans `/app/backend/finance/`:

```python
"""
Mon Nouveau Provider
"""
from typing import List, Dict, Any, Optional
from .base import (
    FinanceProvider, 
    CryptoQuote, 
    StockQuote, 
    MarketOverview,
    register_provider
)

@register_provider  # ← Important: enregistre automatiquement
class MonNouveauProvider(FinanceProvider):
    """
    Description du provider
    """
    
    name = "mon_provider"           # Identifiant unique
    supports_crypto = True          # Supporte les cryptos?
    supports_stocks = False         # Supporte les actions?
    requires_api_key = True         # Nécessite une clé API?
    
    def __init__(self, api_key: Optional[str] = None):
        super().__init__(api_key)
        # Initialisation spécifique
    
    async def get_crypto_quote(self, symbol: str) -> Optional[CryptoQuote]:
        # Implémentation...
        pass
    
    async def get_top_cryptos(self, limit: int = 10) -> List[CryptoQuote]:
        # Implémentation...
        pass
    
    async def get_stock_quote(self, symbol: str) -> Optional[StockQuote]:
        # Implémentation...
        pass
    
    async def get_market_overview(self) -> Optional[MarketOverview]:
        # Implémentation...
        pass
    
    async def search(self, query: str) -> List[Dict[str, Any]]:
        # Implémentation...
        pass
```

---

## Étape 2: Importer dans __init__.py

Ajoutez l'import dans `/app/backend/finance/__init__.py`:

```python
from .coingecko import CoinGeckoProvider
from .mon_nouveau_provider import MonNouveauProvider  # ← Ajouter
```

---

## Étape 3: Configurer la clé API (si nécessaire)

Ajoutez dans `/app/backend/.env`:

```
MON_PROVIDER_KEY=votre_cle_api
```

Et dans `/app/backend/routes/finance.py`, fonction `get_finance_provider()`:

```python
if name == "mon_provider":
    api_key = os.environ.get("MON_PROVIDER_KEY")
```

---

## Étape 4: Tester

```bash
# Vérifier que le provider est listé
curl https://votre-url/api/finance/providers

# Tester une quote
curl "https://votre-url/api/finance/crypto/btc?provider=mon_provider"
```

---

## Providers Populaires à Implémenter

### 1. Binance API (Crypto)
- URL: https://binance-docs.github.io/apidocs/
- Gratuit, pas de clé requise pour données publiques
- Temps réel, très rapide

### 2. Finnhub (Actions US)
- URL: https://finnhub.io/docs/api
- Clé gratuite disponible
- 60 calls/minute gratuit

### 3. Polygon.io (Actions US)
- URL: https://polygon.io/docs/stocks
- Clé gratuite disponible
- Données temps réel

### 4. CoinMarketCap (Crypto)
- URL: https://coinmarketcap.com/api/
- Clé gratuite (limitée)
- Données complètes

### 5. Twelve Data (Multi-asset)
- URL: https://twelvedata.com/docs
- Clé gratuite disponible
- Actions, Forex, Crypto

---

## Models de Données

### CryptoQuote
```python
CryptoQuote(
    symbol="BTC",
    name="Bitcoin",
    price_usd=50000.0,
    change_24h=-2.5,
    market_cap=1000000000000,
    volume_24h=50000000000,
    rank=1,
    provider="coingecko"
)
```

### StockQuote
```python
StockQuote(
    symbol="AAPL",
    name="Apple Inc.",
    price=175.50,
    change=2.30,
    change_percent=1.33,
    high=176.20,
    low=173.80,
    open=174.00,
    previous_close=173.20,
    volume=45000000,
    market_cap=2800000000000,
    provider="yahoo"
)
```

---

## Bonnes Pratiques

1. **Utilisez le cache** via `self.get_cached()` et `self.set_cached()`
2. **Gérez les rate limits** avec des retries et delays
3. **Loggez les erreurs** avec `logger.error()`
4. **Retournez None** en cas d'erreur (pas d'exception)
5. **Documentez** les limites et capacités du provider

---

## Support

Pour questions: consultez les exemples dans `coingecko.py` et `yahoo_finance.py`
