"""
Yahoo Finance Provider (Template)
À activer avec: pip install yfinance

Pour activer ce provider:
1. pip install yfinance
2. Décommenter l'import dans finance/__init__.py
"""
import logging
from typing import List, Dict, Any, Optional

from .base import (
    FinanceProvider, 
    CryptoQuote, 
    StockQuote, 
    MarketOverview,
    register_provider
)

logger = logging.getLogger(__name__)

# Décommenter pour activer
# @register_provider
class YahooFinanceProvider(FinanceProvider):
    """
    Provider Yahoo Finance
    Supporte: Actions, ETFs, Indices, Crypto
    Documentation: https://pypi.org/project/yfinance/
    
    Installation: pip install yfinance
    """
    
    name = "yahoo"
    supports_crypto = True
    supports_stocks = True
    requires_api_key = False
    
    def __init__(self, api_key: Optional[str] = None):
        super().__init__(api_key)
        try:
            import yfinance as yf
            self.yf = yf
            self._available = True
        except ImportError:
            logger.warning("yfinance not installed. Run: pip install yfinance")
            self._available = False
    
    async def get_crypto_quote(self, symbol: str) -> Optional[CryptoQuote]:
        """Obtenir quote crypto (format: BTC-USD)"""
        if not self._available:
            return None
        
        cache_key = f"crypto_{symbol}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        try:
            # Yahoo utilise le format SYMBOL-USD pour les cryptos
            ticker_symbol = f"{symbol.upper()}-USD"
            ticker = self.yf.Ticker(ticker_symbol)
            info = ticker.info
            
            if not info or 'regularMarketPrice' not in info:
                return None
            
            result = CryptoQuote(
                symbol=symbol.upper(),
                name=info.get('shortName', symbol),
                price_usd=info.get('regularMarketPrice', 0),
                change_24h=info.get('regularMarketChangePercent', 0),
                market_cap=info.get('marketCap'),
                volume_24h=info.get('volume24Hr'),
                provider=self.name
            )
            
            self.set_cached(cache_key, result)
            return result
            
        except Exception as e:
            logger.error(f"Yahoo crypto quote error: {e}")
            return None
    
    async def get_top_cryptos(self, limit: int = 10) -> List[CryptoQuote]:
        """Yahoo Finance ne supporte pas la liste des top cryptos"""
        # Pour cette fonctionnalité, utiliser CoinGecko
        return []
    
    async def get_stock_quote(self, symbol: str) -> Optional[StockQuote]:
        """Obtenir quote action"""
        if not self._available:
            return None
        
        cache_key = f"stock_{symbol}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        try:
            ticker = self.yf.Ticker(symbol.upper())
            info = ticker.info
            
            if not info or 'regularMarketPrice' not in info:
                return None
            
            result = StockQuote(
                symbol=symbol.upper(),
                name=info.get('shortName', symbol),
                price=info.get('regularMarketPrice', 0),
                change=info.get('regularMarketChange', 0),
                change_percent=info.get('regularMarketChangePercent', 0),
                high=info.get('regularMarketDayHigh'),
                low=info.get('regularMarketDayLow'),
                open=info.get('regularMarketOpen'),
                previous_close=info.get('regularMarketPreviousClose'),
                volume=info.get('regularMarketVolume'),
                market_cap=info.get('marketCap'),
                provider=self.name
            )
            
            self.set_cached(cache_key, result)
            return result
            
        except Exception as e:
            logger.error(f"Yahoo stock quote error: {e}")
            return None
    
    async def get_market_overview(self) -> Optional[MarketOverview]:
        """Aperçu marché via indices majeurs"""
        if not self._available:
            return None
        
        # Yahoo ne fournit pas de market overview global
        # On pourrait calculer à partir des indices
        return None
    
    async def search(self, query: str) -> List[Dict[str, Any]]:
        """Rechercher des symboles"""
        if not self._available:
            return []
        
        cache_key = f"search_{query}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        try:
            # yfinance n'a pas de fonction de recherche native
            # On peut utiliser une approche basique
            ticker = self.yf.Ticker(query.upper())
            info = ticker.info
            
            if info and 'shortName' in info:
                result = [{
                    "symbol": query.upper(),
                    "name": info.get('shortName', ''),
                    "type": info.get('quoteType', 'EQUITY').lower(),
                    "exchange": info.get('exchange', '')
                }]
                self.set_cached(cache_key, result)
                return result
            
            return []
            
        except Exception as e:
            logger.error(f"Yahoo search error: {e}")
            return []
    
    async def get_historical(self, symbol: str, period: str = "1mo") -> List[Dict[str, Any]]:
        """
        Obtenir données historiques
        Periods: 1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max
        """
        if not self._available:
            return []
        
        try:
            ticker = self.yf.Ticker(symbol.upper())
            hist = ticker.history(period=period)
            
            return [
                {
                    "date": idx.strftime("%Y-%m-%d"),
                    "open": row["Open"],
                    "high": row["High"],
                    "low": row["Low"],
                    "close": row["Close"],
                    "volume": row["Volume"]
                }
                for idx, row in hist.iterrows()
            ]
            
        except Exception as e:
            logger.error(f"Yahoo historical error: {e}")
            return []
    
    async def health_check(self) -> bool:
        """Vérifier disponibilité"""
        return self._available
