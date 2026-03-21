"""
Finance Providers Package
Ajouter de nouveaux providers ici
"""
from .base import (
    FinanceProvider, 
    CryptoQuote, 
    StockQuote, 
    MarketOverview,
    PROVIDERS,
    register_provider,
    get_provider,
    list_providers
)

# Import des providers pour les enregistrer automatiquement
from .coingecko import CoinGeckoProvider

# Futurs providers à ajouter:
# from .yahoo_finance import YahooFinanceProvider
# from .alpha_vantage import AlphaVantageProvider
# from .binance import BinanceProvider

__all__ = [
    'FinanceProvider',
    'CryptoQuote',
    'StockQuote', 
    'MarketOverview',
    'PROVIDERS',
    'register_provider',
    'get_provider',
    'list_providers',
    'CoinGeckoProvider',
]
