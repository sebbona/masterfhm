"""
Market Data Service
Generates simulated market data for testing and demo purposes
"""
import random
from typing import Dict, List, Optional
from datetime import datetime, timezone, timedelta
import asyncio
import math

from models.schemas import MarketData, TRADING_PAIRS, Timeframe


# Base prices for each pair
BASE_PRICES = {
    "EURUSD": 1.0850,
    "GBPUSD": 1.2650,
    "USDCHF": 0.8750,
    "USDJPY": 149.50,
    "XAUUSD": 2350.00,
    "BTCUSD": 67500.00
}

# Pip values for each pair
PIP_VALUES = {
    "EURUSD": 0.0001,
    "GBPUSD": 0.0001,
    "USDCHF": 0.0001,
    "USDJPY": 0.01,
    "XAUUSD": 0.01,
    "BTCUSD": 1.0
}


class MarketDataService:
    """Service for generating and managing market data"""
    
    def __init__(self):
        self.current_prices: Dict[str, float] = BASE_PRICES.copy()
        self.price_history: Dict[str, List[Dict]] = {pair: [] for pair in TRADING_PAIRS}
        self._volatility_multiplier = 1.0
        self._trend_bias: Dict[str, float] = {pair: 0 for pair in TRADING_PAIRS}
    
    def get_current_price(self, pair: str) -> float:
        """Get current price for a pair"""
        return self.current_prices.get(pair, BASE_PRICES.get(pair, 1.0))
    
    def simulate_tick(self, pair: str) -> MarketData:
        """Simulate a new price tick"""
        current = self.current_prices.get(pair, BASE_PRICES.get(pair, 1.0))
        pip = PIP_VALUES.get(pair, 0.0001)
        
        # Random walk with trend bias
        trend = self._trend_bias.get(pair, 0)
        change = (random.gauss(trend, 1) * pip * self._volatility_multiplier * random.uniform(0.5, 2))
        
        new_price = current + change
        self.current_prices[pair] = new_price
        
        # Calculate spread based on pair
        base_spread = 1 if pair in ["EURUSD", "GBPUSD"] else 2
        if pair == "XAUUSD":
            base_spread = 3
        elif pair == "BTCUSD":
            base_spread = 50
        
        spread_pips = base_spread + random.uniform(0, 1)
        spread = spread_pips * pip
        
        bid = new_price
        ask = new_price + spread
        
        # High/Low for the day
        high = new_price * (1 + random.uniform(0.001, 0.005))
        low = new_price * (1 - random.uniform(0.001, 0.005))
        
        volume = random.uniform(1000, 10000)
        
        market_data = MarketData(
            pair=pair,
            bid=round(bid, 5),
            ask=round(ask, 5),
            spread=round(spread_pips, 1),
            high=round(high, 5),
            low=round(low, 5),
            volume=round(volume, 0)
        )
        
        # Store in history
        self._add_to_history(pair, market_data)
        
        return market_data
    
    def _add_to_history(self, pair: str, data: MarketData):
        """Add data point to history"""
        history = self.price_history[pair]
        history.append({
            "timestamp": data.timestamp.isoformat(),
            "price": data.bid,
            "volume": data.volume
        })
        
        # Keep only last 1000 points
        if len(history) > 1000:
            self.price_history[pair] = history[-1000:]
    
    def get_technical_data(self, pair: str) -> Dict:
        """Get technical indicator data for analysis"""
        price = self.get_current_price(pair)
        pip = PIP_VALUES.get(pair, 0.0001)
        
        # Simulate technical indicators
        rsi = random.uniform(25, 75)
        macd = random.gauss(0, pip * 10)
        macd_signal = macd + random.gauss(0, pip * 5)
        macd_histogram = macd - macd_signal
        
        sma_20 = price * (1 + random.gauss(0, 0.002))
        std_20 = price * random.uniform(0.005, 0.015)
        
        bb_upper = sma_20 + (2 * std_20)
        bb_lower = sma_20 - (2 * std_20)
        bb_middle = sma_20
        
        ema_9 = price * (1 + random.gauss(0, 0.001))
        ema_21 = price * (1 + random.gauss(0, 0.002))
        
        # Determine trend
        trend = "UP" if ema_9 > ema_21 else "DOWN" if ema_9 < ema_21 else "SIDEWAYS"
        
        # VWAP
        vwap = price * (1 + random.gauss(0, 0.001))
        
        # Support/Resistance
        swing_range = price * 0.02
        swing_high = price + swing_range * random.uniform(0.3, 1)
        swing_low = price - swing_range * random.uniform(0.3, 1)
        resistance = price + swing_range * random.uniform(0.1, 0.5)
        support = price - swing_range * random.uniform(0.1, 0.5)
        
        # ATR
        atr = price * random.uniform(0.005, 0.02)
        
        # Ichimoku
        tenkan = price * (1 + random.gauss(0, 0.001))
        kijun = price * (1 + random.gauss(0, 0.002))
        senkou_a = price * (1 + random.gauss(0, 0.003))
        senkou_b = price * (1 + random.gauss(0, 0.003))
        chikou = price * (1 + random.gauss(0, 0.002))
        
        return {
            "pair": pair,
            "close": price,
            "open": price * (1 + random.gauss(0, 0.001)),
            "high": price * (1 + random.uniform(0, 0.005)),
            "low": price * (1 - random.uniform(0, 0.005)),
            "prev_close": price * (1 + random.gauss(0, 0.001)),
            "volume": random.uniform(5000, 15000),
            "avg_volume": 10000,
            
            # RSI
            "rsi": rsi,
            
            # MACD
            "macd": macd,
            "macd_signal": macd_signal,
            "macd_histogram": macd_histogram,
            
            # Bollinger Bands
            "bb_upper": bb_upper,
            "bb_lower": bb_lower,
            "bb_middle": bb_middle,
            
            # Moving Averages
            "sma_20": sma_20,
            "std_20": std_20,
            "ema_9": ema_9,
            "ema_21": ema_21,
            "prev_ema_9": ema_9 * (1 + random.gauss(0, 0.0005)),
            "prev_ema_21": ema_21 * (1 + random.gauss(0, 0.0005)),
            
            # Trend
            "trend": trend,
            
            # Volume Profile
            "vwap": vwap,
            
            # Support/Resistance
            "swing_high": swing_high,
            "swing_low": swing_low,
            "resistance": resistance,
            "support": support,
            
            # ATR
            "atr": atr,
            
            # Ichimoku
            "tenkan": tenkan,
            "kijun": kijun,
            "senkou_a": senkou_a,
            "senkou_b": senkou_b,
            "chikou": chikou,
            
            # Sentiment (will be updated by sentiment service)
            "sentiment": "neutral",
            "sentiment_score": 0,
            
            # Pattern
            "pattern": random.choice([None, "Double Bottom", "Flag", "Triangle", "Head and Shoulders"]),
            "pattern_confidence": random.uniform(0.6, 0.9),
            
            # Risk factors
            "spread": random.uniform(1, 3),
            "news_risk": random.choice([True, False, False, False]),
            "session": random.choice(["LONDON", "NEW_YORK", "TOKYO", "SYDNEY"])
        }
    
    def get_candle_data(self, pair: str, timeframe: Timeframe, count: int = 100) -> List[Dict]:
        """Generate OHLCV candle data for charts"""
        candles = []
        price = self.get_current_price(pair)
        pip = PIP_VALUES.get(pair, 0.0001)
        
        # Timeframe in minutes
        tf_minutes = {
            Timeframe.M1: 1, Timeframe.M5: 5, Timeframe.M15: 15,
            Timeframe.M30: 30, Timeframe.H1: 60, Timeframe.H4: 240,
            Timeframe.D1: 1440
        }
        
        minutes = tf_minutes.get(timeframe, 60)
        current_time = datetime.now(timezone.utc)
        
        # Generate historical candles
        for i in range(count, 0, -1):
            candle_time = current_time - timedelta(minutes=minutes * i)
            
            # Random OHLC
            open_price = price * (1 + random.gauss(0, 0.002))
            close_price = open_price * (1 + random.gauss(0, 0.001))
            high_price = max(open_price, close_price) * (1 + random.uniform(0, 0.002))
            low_price = min(open_price, close_price) * (1 - random.uniform(0, 0.002))
            volume = random.uniform(1000, 10000)
            
            candles.append({
                "time": candle_time.isoformat(),
                "open": round(open_price, 5),
                "high": round(high_price, 5),
                "low": round(low_price, 5),
                "close": round(close_price, 5),
                "volume": round(volume, 0)
            })
            
            # Update price for next candle
            price = close_price
        
        return candles
    
    def set_trend_bias(self, pair: str, bias: float):
        """Set trend bias for a pair (-1 to 1)"""
        self._trend_bias[pair] = max(-1, min(1, bias))
    
    def set_volatility(self, multiplier: float):
        """Set volatility multiplier"""
        self._volatility_multiplier = max(0.1, min(5, multiplier))


# Global instance
market_data_service = MarketDataService()
