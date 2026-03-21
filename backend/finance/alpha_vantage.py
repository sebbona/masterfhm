"""
Alpha Vantage Provider (Template)
API pour actions, forex, crypto avec clé gratuite

Pour activer ce provider:
1. Obtenir une clé API gratuite: https://www.alphavantage.co/support/#api-key
2. Ajouter ALPHA_VANTAGE_KEY dans .env
3. Décommenter l'import dans finance/__init__.py
"""
import httpx
import asyncio
import logging
from typing import List, Dict, Any, Optional
import os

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
class AlphaVantageProvider(FinanceProvider):
    """
    Provider Alpha Vantage
    Supporte: Actions US, Forex, Crypto
    Documentation: https://www.alphavantage.co/documentation/
    
    Limites API gratuite: 5 requêtes/minute, 500/jour
    """
    
    name = "alphavantage"
    supports_crypto = True
    supports_stocks = True
    requires_api_key = True
    
    API_BASE = "https://www.alphavantage.co/query"
    
    def __init__(self, api_key: Optional[str] = None):
        super().__init__(api_key)
        self.api_key = api_key or os.environ.get('ALPHA_VANTAGE_KEY', '')
        self.cache_duration = 300  # 5 minutes (rate limit)
    
    async def _fetch(self, function: str, **params) -> Optional[Dict]:
        """Faire une requête à l'API"""
        if not self.api_key:
            logger.warning("Alpha Vantage API key not configured")
            return None
        
        all_params = {
            "function": function,
            "apikey": self.api_key,
            **params
        }
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(self.API_BASE, params=all_params, timeout=15.0)
                
                if response.status_code != 200:
                    return None
                
                data = response.json()
                
                # Vérifier les erreurs API
                if "Error Message" in data or "Note" in data:
                    logger.warning(f"Alpha Vantage error: {data}")
                    return None
                
                return data
                
        except Exception as e:
            logger.error(f"Alpha Vantage fetch error: {e}")
            return None
    
    async def get_crypto_quote(self, symbol: str) -> Optional[CryptoQuote]:
        """Obtenir quote crypto"""
        cache_key = f"crypto_{symbol}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        data = await self._fetch(
            "CURRENCY_EXCHANGE_RATE",
            from_currency=symbol.upper(),
            to_currency="USD"
        )
        
        if not data or "Realtime Currency Exchange Rate" not in data:
            return None
        
        rate_data = data["Realtime Currency Exchange Rate"]
        
        result = CryptoQuote(
            symbol=symbol.upper(),
            name=rate_data.get("2. From_Currency Name", symbol),
            price_usd=float(rate_data.get("5. Exchange Rate", 0)),
            change_24h=0,  # Non fourni par cette API
            provider=self.name
        )
        
        self.set_cached(cache_key, result)
        return result
    
    async def get_top_cryptos(self, limit: int = 10) -> List[CryptoQuote]:
        """Alpha Vantage ne supporte pas la liste des top cryptos"""
        return []
    
    async def get_stock_quote(self, symbol: str) -> Optional[StockQuote]:
        """Obtenir quote action"""
        cache_key = f"stock_{symbol}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        data = await self._fetch("GLOBAL_QUOTE", symbol=symbol.upper())
        
        if not data or "Global Quote" not in data:
            return None
        
        quote = data["Global Quote"]
        
        if not quote:
            return None
        
        result = StockQuote(
            symbol=quote.get("01. symbol", symbol),
            price=float(quote.get("05. price", 0)),
            change=float(quote.get("09. change", 0)),
            change_percent=float(quote.get("10. change percent", "0%").replace("%", "")),
            high=float(quote.get("03. high", 0)) if quote.get("03. high") else None,
            low=float(quote.get("04. low", 0)) if quote.get("04. low") else None,
            open=float(quote.get("02. open", 0)) if quote.get("02. open") else None,
            previous_close=float(quote.get("08. previous close", 0)) if quote.get("08. previous close") else None,
            volume=int(quote.get("06. volume", 0)) if quote.get("06. volume") else None,
            provider=self.name
        )
        
        self.set_cached(cache_key, result)
        return result
    
    async def get_market_overview(self) -> Optional[MarketOverview]:
        """Non supporté directement"""
        return None
    
    async def search(self, query: str) -> List[Dict[str, Any]]:
        """Rechercher des symboles"""
        cache_key = f"search_{query}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        data = await self._fetch("SYMBOL_SEARCH", keywords=query)
        
        if not data or "bestMatches" not in data:
            return []
        
        result = [
            {
                "symbol": match.get("1. symbol", ""),
                "name": match.get("2. name", ""),
                "type": match.get("3. type", ""),
                "region": match.get("4. region", ""),
                "currency": match.get("8. currency", "")
            }
            for match in data["bestMatches"][:10]
        ]
        
        self.set_cached(cache_key, result)
        return result
    
    async def get_intraday(self, symbol: str, interval: str = "5min") -> List[Dict[str, Any]]:
        """
        Obtenir données intraday
        Intervals: 1min, 5min, 15min, 30min, 60min
        """
        data = await self._fetch(
            "TIME_SERIES_INTRADAY",
            symbol=symbol.upper(),
            interval=interval,
            outputsize="compact"
        )
        
        if not data:
            return []
        
        time_series_key = f"Time Series ({interval})"
        time_series = data.get(time_series_key, {})
        
        return [
            {
                "datetime": dt,
                "open": float(values["1. open"]),
                "high": float(values["2. high"]),
                "low": float(values["3. low"]),
                "close": float(values["4. close"]),
                "volume": int(values["5. volume"])
            }
            for dt, values in list(time_series.items())[:50]
        ]
    
    async def health_check(self) -> bool:
        """Vérifier disponibilité"""
        if not self.api_key:
            return False
        # Test avec une requête simple
        data = await self._fetch("GLOBAL_QUOTE", symbol="IBM")
        return data is not None
