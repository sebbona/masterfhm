"""
E.V.E AI Assistant - Finance Routes (Market Data)
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import logging
import httpx
from datetime import datetime, timezone
import asyncio

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/finance", tags=["finance"])

# Simple in-memory cache
_cache = {}
_cache_time = {}
CACHE_DURATION = 60  # seconds


class StockQuote(BaseModel):
    """Stock quote data"""
    symbol: str
    price: float
    change: float
    change_percent: float
    high: float
    low: float
    volume: int
    timestamp: str


class CryptoQuote(BaseModel):
    """Cryptocurrency quote data"""
    symbol: str
    price_usd: float
    change_24h: float
    market_cap: float
    volume_24h: float


class MarketNews(BaseModel):
    """Market news item"""
    title: str
    summary: str
    source: str
    url: str
    published: str


# Using free APIs for market data
COINGECKO_API = "https://api.coingecko.com/api/v3"


def get_cached(key):
    """Get cached data if still valid"""
    if key in _cache and key in _cache_time:
        if (datetime.now(timezone.utc).timestamp() - _cache_time[key]) < CACHE_DURATION:
            return _cache[key]
    return None


def set_cached(key, data):
    """Cache data"""
    _cache[key] = data
    _cache_time[key] = datetime.now(timezone.utc).timestamp()


async def fetch_with_retry(url, params=None, max_retries=3):
    """Fetch with retry and rate limit handling"""
    for attempt in range(max_retries):
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(url, params=params, timeout=15.0)
                
                if response.status_code == 429:
                    # Rate limited - wait and retry
                    wait_time = (attempt + 1) * 2
                    logger.warning(f"Rate limited, waiting {wait_time}s...")
                    await asyncio.sleep(wait_time)
                    continue
                    
                return response
        except Exception as e:
            if attempt < max_retries - 1:
                await asyncio.sleep(1)
            else:
                raise e
    return None


@router.get("/crypto/{symbol}", response_model=CryptoQuote)
async def get_crypto_quote(symbol: str):
    """
    Get cryptocurrency quote from CoinGecko (free API)
    Supported: bitcoin, ethereum, solana, cardano, etc.
    """
    cache_key = f"crypto_{symbol}"
    cached = get_cached(cache_key)
    if cached:
        return cached
    
    try:
        # Map common symbols to CoinGecko IDs
        symbol_map = {
            "btc": "bitcoin",
            "eth": "ethereum",
            "sol": "solana",
            "ada": "cardano",
            "xrp": "ripple",
            "doge": "dogecoin",
            "dot": "polkadot",
            "matic": "matic-network",
            "link": "chainlink",
            "uni": "uniswap"
        }
        
        coin_id = symbol_map.get(symbol.lower(), symbol.lower())
        
        response = await fetch_with_retry(
            f"{COINGECKO_API}/simple/price",
            params={
                "ids": coin_id,
                "vs_currencies": "usd",
                "include_24hr_change": "true",
                "include_market_cap": "true",
                "include_24hr_vol": "true"
            }
        )
        
        if not response or response.status_code != 200:
            raise HTTPException(status_code=404, detail=f"Crypto {symbol} not found")
        
        data = response.json()
        
        if coin_id not in data:
            raise HTTPException(status_code=404, detail=f"Crypto {symbol} not found")
        
        coin_data = data[coin_id]
        
        result = CryptoQuote(
            symbol=symbol.upper(),
            price_usd=coin_data.get("usd", 0),
            change_24h=coin_data.get("usd_24h_change", 0),
            market_cap=coin_data.get("usd_market_cap", 0),
            volume_24h=coin_data.get("usd_24h_vol", 0)
        )
        
        set_cached(cache_key, result)
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Crypto quote error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/crypto/top/{limit}")
async def get_top_cryptos(limit: int = 10):
    """Get top cryptocurrencies by market cap"""
    cache_key = f"top_cryptos_{limit}"
    cached = get_cached(cache_key)
    if cached:
        return cached
    
    try:
        response = await fetch_with_retry(
            f"{COINGECKO_API}/coins/markets",
            params={
                "vs_currency": "usd",
                "order": "market_cap_desc",
                "per_page": min(limit, 50),
                "page": 1,
                "sparkline": "false"
            }
        )
        
        if not response or response.status_code != 200:
            raise HTTPException(status_code=500, detail="Failed to fetch crypto data")
        
        data = response.json()
        
        result = [
            {
                "symbol": coin["symbol"].upper(),
                "name": coin["name"],
                "price_usd": coin["current_price"],
                "change_24h": coin.get("price_change_percentage_24h", 0),
                "market_cap": coin["market_cap"],
                "volume_24h": coin.get("total_volume", 0),
                "rank": coin["market_cap_rank"]
            }
            for coin in data
        ]
        
        set_cached(cache_key, result)
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Top cryptos error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/trending")
async def get_trending():
    """Get trending cryptocurrencies"""
    cache_key = "trending"
    cached = get_cached(cache_key)
    if cached:
        return cached
    
    try:
        response = await fetch_with_retry(
            f"{COINGECKO_API}/search/trending"
        )
        
        if not response or response.status_code != 200:
            raise HTTPException(status_code=500, detail="Failed to fetch trending data")
        
        data = response.json()
        
        result = {
            "coins": [
                {
                    "name": item["item"]["name"],
                    "symbol": item["item"]["symbol"],
                    "rank": item["item"]["market_cap_rank"],
                    "score": item["item"]["score"]
                }
                for item in data.get("coins", [])[:10]
            ]
        }
        
        set_cached(cache_key, result)
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Trending error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/global")
async def get_global_market():
    """Get global cryptocurrency market data"""
    cache_key = "global_market"
    cached = get_cached(cache_key)
    if cached:
        return cached
    
    try:
        response = await fetch_with_retry(
            f"{COINGECKO_API}/global"
        )
        
        if not response or response.status_code != 200:
            raise HTTPException(status_code=500, detail="Failed to fetch global data")
        
        data = response.json()["data"]
        
        result = {
            "total_market_cap_usd": data["total_market_cap"]["usd"],
            "total_volume_24h_usd": data["total_volume"]["usd"],
            "btc_dominance": data["market_cap_percentage"]["btc"],
            "eth_dominance": data["market_cap_percentage"]["eth"],
            "active_cryptocurrencies": data["active_cryptocurrencies"],
            "markets": data["markets"],
            "market_cap_change_24h": data["market_cap_change_percentage_24h_usd"]
        }
        
        set_cached(cache_key, result)
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Global market error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
