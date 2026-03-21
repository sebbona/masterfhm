"""
E.V.E AI Assistant - Finance Routes
Architecture modulaire avec providers extensibles
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
import logging
import os

from finance import (
    get_provider, 
    list_providers,
    CryptoQuote,
    StockQuote,
    MarketOverview
)
from finance.coingecko import CoinGeckoProvider

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/finance", tags=["finance"])

# Provider par défaut
DEFAULT_PROVIDER = "coingecko"

# Instance des providers (lazy loading)
_providers = {}


def get_finance_provider(name: str = DEFAULT_PROVIDER):
    """Obtenir une instance de provider (avec cache)"""
    if name not in _providers:
        api_key = None
        if name == "alphavantage":
            api_key = os.environ.get("ALPHA_VANTAGE_KEY")
        
        provider = get_provider(name, api_key)
        if provider:
            _providers[name] = provider
    
    return _providers.get(name)


# ============================================================
# Routes Providers
# ============================================================

@router.get("/providers")
async def get_available_providers():
    """
    Lister tous les providers de données financières disponibles
    
    Retourne la liste des providers avec leurs capacités:
    - supports_crypto: Supporte les données crypto
    - supports_stocks: Supporte les données actions
    - requires_api_key: Nécessite une clé API
    """
    return {
        "providers": list_providers(),
        "default": DEFAULT_PROVIDER
    }


@router.get("/providers/{provider_name}/status")
async def check_provider_status(provider_name: str):
    """Vérifier le statut d'un provider"""
    provider = get_finance_provider(provider_name)
    if not provider:
        raise HTTPException(status_code=404, detail=f"Provider '{provider_name}' non trouvé")
    
    is_healthy = await provider.health_check()
    
    return {
        "provider": provider_name,
        "status": "online" if is_healthy else "offline",
        "supports_crypto": provider.supports_crypto,
        "supports_stocks": provider.supports_stocks
    }


# ============================================================
# Routes Crypto
# ============================================================

@router.get("/crypto/{symbol}")
async def get_crypto_quote(
    symbol: str,
    provider: str = Query(DEFAULT_PROVIDER, description="Provider à utiliser")
):
    """
    Obtenir la quote d'une cryptomonnaie
    
    Symboles supportés: BTC, ETH, SOL, ADA, XRP, DOGE, DOT, etc.
    """
    finance_provider = get_finance_provider(provider)
    if not finance_provider:
        raise HTTPException(status_code=404, detail=f"Provider '{provider}' non trouvé")
    
    if not finance_provider.supports_crypto:
        raise HTTPException(status_code=400, detail=f"Provider '{provider}' ne supporte pas les cryptos")
    
    quote = await finance_provider.get_crypto_quote(symbol)
    if not quote:
        raise HTTPException(status_code=404, detail=f"Crypto '{symbol}' non trouvée")
    
    return quote


@router.get("/crypto/top/{limit}")
async def get_top_cryptos(
    limit: int = 10,
    provider: str = Query(DEFAULT_PROVIDER, description="Provider à utiliser")
):
    """
    Obtenir les top cryptomonnaies par capitalisation
    
    Limite max: 100
    """
    finance_provider = get_finance_provider(provider)
    if not finance_provider:
        raise HTTPException(status_code=404, detail=f"Provider '{provider}' non trouvé")
    
    if not finance_provider.supports_crypto:
        raise HTTPException(status_code=400, detail=f"Provider '{provider}' ne supporte pas les cryptos")
    
    cryptos = await finance_provider.get_top_cryptos(min(limit, 100))
    
    if not cryptos:
        raise HTTPException(status_code=500, detail="Erreur lors de la récupération des données")
    
    return cryptos


# ============================================================
# Routes Actions (Stocks)
# ============================================================

@router.get("/stock/{symbol}")
async def get_stock_quote(
    symbol: str,
    provider: str = Query("yahoo", description="Provider à utiliser (yahoo, alphavantage)")
):
    """
    Obtenir la quote d'une action
    
    Symboles: AAPL, GOOGL, MSFT, TSLA, etc.
    
    Note: Nécessite un provider qui supporte les actions (Yahoo Finance, Alpha Vantage)
    """
    finance_provider = get_finance_provider(provider)
    if not finance_provider:
        raise HTTPException(status_code=404, detail=f"Provider '{provider}' non trouvé. Providers actions: yahoo, alphavantage")
    
    if not finance_provider.supports_stocks:
        raise HTTPException(status_code=400, detail=f"Provider '{provider}' ne supporte pas les actions")
    
    quote = await finance_provider.get_stock_quote(symbol)
    if not quote:
        raise HTTPException(status_code=404, detail=f"Action '{symbol}' non trouvée")
    
    return quote


# ============================================================
# Routes Marché Global
# ============================================================

@router.get("/global")
async def get_global_market(
    provider: str = Query(DEFAULT_PROVIDER, description="Provider à utiliser")
):
    """
    Obtenir l'aperçu global du marché crypto
    
    Inclut: Market cap total, volume 24h, dominance BTC/ETH
    """
    finance_provider = get_finance_provider(provider)
    if not finance_provider:
        raise HTTPException(status_code=404, detail=f"Provider '{provider}' non trouvé")
    
    overview = await finance_provider.get_market_overview()
    if not overview:
        raise HTTPException(status_code=500, detail="Erreur lors de la récupération des données")
    
    return overview


# ============================================================
# Routes Recherche
# ============================================================

@router.get("/search")
async def search_symbols(
    q: str = Query(..., description="Terme de recherche"),
    provider: str = Query(DEFAULT_PROVIDER, description="Provider à utiliser")
):
    """
    Rechercher des symboles (cryptos, actions)
    """
    finance_provider = get_finance_provider(provider)
    if not finance_provider:
        raise HTTPException(status_code=404, detail=f"Provider '{provider}' non trouvé")
    
    results = await finance_provider.search(q)
    return {"query": q, "results": results, "provider": provider}


# ============================================================
# Routes CoinGecko Spécifiques
# ============================================================

@router.get("/trending")
async def get_trending_cryptos():
    """
    Obtenir les cryptos trending (CoinGecko uniquement)
    """
    provider = get_finance_provider("coingecko")
    if not provider or not isinstance(provider, CoinGeckoProvider):
        raise HTTPException(status_code=500, detail="CoinGecko provider non disponible")
    
    trending = await provider.get_trending()
    return {"trending": trending}
