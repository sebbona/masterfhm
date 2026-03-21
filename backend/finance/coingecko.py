"""
CoinGecko Finance Provider
API gratuite pour les données crypto
"""
import httpx
import asyncio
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


@register_provider
class CoinGeckoProvider(FinanceProvider):
    """
    Provider CoinGecko (gratuit, rate-limited)
    Documentation: https://www.coingecko.com/en/api/documentation
    """
    
    name = "coingecko"
    supports_crypto = True
    supports_stocks = False
    requires_api_key = False  # API gratuite
    
    API_BASE = "https://api.coingecko.com/api/v3"
    
    # Mapping symboles communs -> IDs CoinGecko
    SYMBOL_MAP = {
        "btc": "bitcoin",
        "eth": "ethereum",
        "sol": "solana",
        "ada": "cardano",
        "xrp": "ripple",
        "doge": "dogecoin",
        "dot": "polkadot",
        "matic": "matic-network",
        "link": "chainlink",
        "uni": "uniswap",
        "avax": "avalanche-2",
        "atom": "cosmos",
        "ltc": "litecoin",
        "etc": "ethereum-classic",
        "xlm": "stellar",
        "algo": "algorand",
        "near": "near",
        "ftm": "fantom",
        "sand": "the-sandbox",
        "mana": "decentraland",
        "shib": "shiba-inu",
        "ape": "apecoin",
        "ldo": "lido-dao",
        "crv": "curve-dao-token",
        "aave": "aave",
        "mkr": "maker",
        "snx": "havven",
    }
    
    async def _fetch_with_retry(self, url: str, params: dict = None, max_retries: int = 3) -> Optional[httpx.Response]:
        """Fetch avec retry et gestion rate limit"""
        for attempt in range(max_retries):
            try:
                async with httpx.AsyncClient() as client:
                    response = await client.get(url, params=params, timeout=15.0)
                    
                    if response.status_code == 429:
                        wait_time = (attempt + 1) * 2
                        logger.warning(f"CoinGecko rate limited, waiting {wait_time}s...")
                        await asyncio.sleep(wait_time)
                        continue
                    
                    return response
            except Exception as e:
                logger.error(f"CoinGecko fetch error: {e}")
                if attempt < max_retries - 1:
                    await asyncio.sleep(1)
        return None
    
    def _resolve_symbol(self, symbol: str) -> str:
        """Convertir symbole en ID CoinGecko"""
        return self.SYMBOL_MAP.get(symbol.lower(), symbol.lower())
    
    async def get_crypto_quote(self, symbol: str) -> Optional[CryptoQuote]:
        """Obtenir quote crypto"""
        cache_key = f"crypto_{symbol}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        coin_id = self._resolve_symbol(symbol)
        
        response = await self._fetch_with_retry(
            f"{self.API_BASE}/simple/price",
            params={
                "ids": coin_id,
                "vs_currencies": "usd",
                "include_24hr_change": "true",
                "include_market_cap": "true",
                "include_24hr_vol": "true"
            }
        )
        
        if not response or response.status_code != 200:
            return None
        
        data = response.json()
        if coin_id not in data:
            return None
        
        coin_data = data[coin_id]
        
        result = CryptoQuote(
            symbol=symbol.upper(),
            price_usd=coin_data.get("usd", 0),
            change_24h=coin_data.get("usd_24h_change", 0),
            market_cap=coin_data.get("usd_market_cap", 0),
            volume_24h=coin_data.get("usd_24h_vol", 0),
            provider=self.name
        )
        
        self.set_cached(cache_key, result)
        return result
    
    async def get_top_cryptos(self, limit: int = 10) -> List[CryptoQuote]:
        """Obtenir top cryptos par market cap"""
        cache_key = f"top_cryptos_{limit}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        response = await self._fetch_with_retry(
            f"{self.API_BASE}/coins/markets",
            params={
                "vs_currency": "usd",
                "order": "market_cap_desc",
                "per_page": min(limit, 100),
                "page": 1,
                "sparkline": "false"
            }
        )
        
        if not response or response.status_code != 200:
            return []
        
        data = response.json()
        
        result = [
            CryptoQuote(
                symbol=coin["symbol"].upper(),
                name=coin["name"],
                price_usd=coin["current_price"] or 0,
                change_24h=coin.get("price_change_percentage_24h") or 0,
                market_cap=coin.get("market_cap") or 0,
                volume_24h=coin.get("total_volume") or 0,
                rank=coin.get("market_cap_rank"),
                provider=self.name
            )
            for coin in data
        ]
        
        self.set_cached(cache_key, result)
        return result
    
    async def get_stock_quote(self, symbol: str) -> Optional[StockQuote]:
        """Non supporté par CoinGecko"""
        return None
    
    async def get_market_overview(self) -> Optional[MarketOverview]:
        """Obtenir aperçu global du marché crypto"""
        cache_key = "global_market"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        response = await self._fetch_with_retry(f"{self.API_BASE}/global")
        
        if not response or response.status_code != 200:
            return None
        
        data = response.json().get("data", {})
        
        result = MarketOverview(
            total_market_cap=data.get("total_market_cap", {}).get("usd"),
            total_volume_24h=data.get("total_volume", {}).get("usd"),
            btc_dominance=data.get("market_cap_percentage", {}).get("btc"),
            market_change_24h=data.get("market_cap_change_percentage_24h_usd"),
            provider=self.name
        )
        
        self.set_cached(cache_key, result)
        return result
    
    async def search(self, query: str) -> List[Dict[str, Any]]:
        """Rechercher des cryptos"""
        cache_key = f"search_{query}"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        response = await self._fetch_with_retry(
            f"{self.API_BASE}/search",
            params={"query": query}
        )
        
        if not response or response.status_code != 200:
            return []
        
        data = response.json()
        
        result = [
            {
                "symbol": coin.get("symbol", "").upper(),
                "name": coin.get("name", ""),
                "id": coin.get("id", ""),
                "rank": coin.get("market_cap_rank"),
                "type": "crypto"
            }
            for coin in data.get("coins", [])[:20]
        ]
        
        self.set_cached(cache_key, result)
        return result
    
    async def get_trending(self) -> List[Dict[str, Any]]:
        """Obtenir cryptos trending"""
        cache_key = "trending"
        cached = self.get_cached(cache_key)
        if cached:
            return cached
        
        response = await self._fetch_with_retry(f"{self.API_BASE}/search/trending")
        
        if not response or response.status_code != 200:
            return []
        
        data = response.json()
        
        result = [
            {
                "symbol": item["item"]["symbol"],
                "name": item["item"]["name"],
                "rank": item["item"]["market_cap_rank"],
                "score": item["item"]["score"]
            }
            for item in data.get("coins", [])[:10]
        ]
        
        self.set_cached(cache_key, result)
        return result
    
    async def health_check(self) -> bool:
        """Vérifier disponibilité CoinGecko"""
        response = await self._fetch_with_retry(f"{self.API_BASE}/ping")
        return response is not None and response.status_code == 200
