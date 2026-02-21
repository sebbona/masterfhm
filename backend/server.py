from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import asyncio
import random
import json
import ta
import pandas as pd
import numpy as np
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="MT4 Algo Trading Bot")
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ===================== MODELS =====================

class TimeFrame(str, Enum):
    M1 = "M1"
    M5 = "M5"
    M15 = "M15"
    H1 = "H1"
    H4 = "H4"
    D1 = "D1"

class TradeSide(str, Enum):
    BUY = "BUY"
    SELL = "SELL"

class TradeStatus(str, Enum):
    OPEN = "OPEN"
    CLOSED = "CLOSED"
    PENDING = "PENDING"

class StrategyType(str, Enum):
    RSI_MACD_EMA = "RSI_MACD_EMA"
    MA_CROSSOVER = "MA_CROSSOVER"
    BOLLINGER_BREAKOUT = "BOLLINGER_BREAKOUT"
    RSI_DIVERGENCE = "RSI_DIVERGENCE"
    MACD_HISTOGRAM = "MACD_HISTOGRAM"
    STOCHASTIC = "STOCHASTIC"
    ICHIMOKU = "ICHIMOKU"
    SUPPORT_RESISTANCE = "SUPPORT_RESISTANCE"
    SCALPING_EMA = "SCALPING_EMA"
    MEAN_REVERSION = "MEAN_REVERSION"

class Strategy(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: StrategyType
    enabled: bool = True
    timeframes: List[TimeFrame] = [TimeFrame.M15, TimeFrame.H1]
    symbols: List[str] = ["EURUSD", "GBPUSD"]
    risk_percent: float = 1.0
    stop_loss_pips: int = 30
    take_profit_pips: int = 60
    description: str = ""

class StrategyCreate(BaseModel):
    name: str
    type: StrategyType
    enabled: bool = True
    timeframes: List[TimeFrame] = [TimeFrame.M15, TimeFrame.H1]
    symbols: List[str] = ["EURUSD", "GBPUSD"]
    risk_percent: float = 1.0
    stop_loss_pips: int = 30
    take_profit_pips: int = 60
    description: str = ""

class Trade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    symbol: str
    side: TradeSide
    entry_price: float
    current_price: float = 0.0
    stop_loss: float
    take_profit: float
    lot_size: float
    pnl: float = 0.0
    status: TradeStatus = TradeStatus.OPEN
    strategy_name: str
    timeframe: TimeFrame
    opened_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    closed_at: Optional[str] = None

class Signal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    symbol: str
    side: TradeSide
    strategy: str
    timeframe: TimeFrame
    entry_price: float
    stop_loss: float
    take_profit: float
    confidence: float
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AccountInfo(BaseModel):
    balance: float = 10000.0
    equity: float = 10000.0
    margin: float = 0.0
    free_margin: float = 10000.0
    margin_level: float = 0.0
    profit: float = 0.0
    today_pnl: float = 0.0
    total_trades: int = 0
    winning_trades: int = 0
    losing_trades: int = 0

class MT4Config(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "default"
    broker: str = "Vantage"
    account_number: str = ""
    server: str = ""
    connected: bool = False
    last_heartbeat: Optional[str] = None

# ===================== DATA STORAGE =====================

# Simulated market data
SYMBOLS = ["EURUSD", "USDCHF", "GBPUSD", "USDJPY", "BTCUSD", "XAUUSD"]
BASE_PRICES = {
    "EURUSD": 1.0850,
    "USDCHF": 0.8750,
    "GBPUSD": 1.2650,
    "USDJPY": 149.50,
    "BTCUSD": 43500.0,
    "XAUUSD": 2050.0
}

PIP_VALUES = {
    "EURUSD": 0.0001,
    "USDCHF": 0.0001,
    "GBPUSD": 0.0001,
    "USDJPY": 0.01,
    "BTCUSD": 1.0,
    "XAUUSD": 0.1
}

current_prices: Dict[str, float] = {s: BASE_PRICES[s] for s in SYMBOLS}
active_connections: List[WebSocket] = []
account_info = AccountInfo()

# ===================== STRATEGY IMPLEMENTATIONS =====================

class TradingStrategies:
    @staticmethod
    def generate_candles(symbol: str, count: int = 100) -> pd.DataFrame:
        """Generate simulated OHLCV data"""
        base = BASE_PRICES[symbol]
        pip = PIP_VALUES[symbol]
        volatility = pip * 50
        
        data = []
        price = base
        now = datetime.now(timezone.utc)
        
        for i in range(count):
            change = random.gauss(0, volatility)
            open_p = price
            close_p = price + change
            high = max(open_p, close_p) + abs(random.gauss(0, volatility * 0.5))
            low = min(open_p, close_p) - abs(random.gauss(0, volatility * 0.5))
            volume = random.randint(100, 1000)
            
            data.append({
                'time': (now - timedelta(minutes=count - i)).isoformat(),
                'open': round(open_p, 5),
                'high': round(high, 5),
                'low': round(low, 5),
                'close': round(close_p, 5),
                'volume': volume
            })
            price = close_p
        
        return pd.DataFrame(data)
    
    @staticmethod
    def rsi_macd_ema(df: pd.DataFrame) -> Optional[Dict]:
        """RSI + MACD + EMA Strategy"""
        df['rsi'] = ta.momentum.RSIIndicator(df['close'], window=14).rsi()
        df['ema_9'] = ta.trend.EMAIndicator(df['close'], window=9).ema_indicator()
        df['ema_21'] = ta.trend.EMAIndicator(df['close'], window=21).ema_indicator()
        macd = ta.trend.MACD(df['close'])
        df['macd'] = macd.macd()
        df['macd_signal'] = macd.macd_signal()
        
        last = df.iloc[-1]
        prev = df.iloc[-2]
        
        # Buy signal
        if (last['ema_9'] > last['ema_21'] and 
            last['rsi'] < 70 and prev['rsi'] < 30 and
            last['macd'] > last['macd_signal']):
            return {'side': 'BUY', 'confidence': 0.75}
        
        # Sell signal
        if (last['ema_9'] < last['ema_21'] and 
            last['rsi'] > 30 and prev['rsi'] > 70 and
            last['macd'] < last['macd_signal']):
            return {'side': 'SELL', 'confidence': 0.75}
        
        return None
    
    @staticmethod
    def ma_crossover(df: pd.DataFrame) -> Optional[Dict]:
        """Moving Average Crossover"""
        df['sma_20'] = ta.trend.SMAIndicator(df['close'], window=20).sma_indicator()
        df['sma_50'] = ta.trend.SMAIndicator(df['close'], window=50).sma_indicator()
        
        last = df.iloc[-1]
        prev = df.iloc[-2]
        
        # Golden Cross
        if prev['sma_20'] <= prev['sma_50'] and last['sma_20'] > last['sma_50']:
            return {'side': 'BUY', 'confidence': 0.70}
        
        # Death Cross
        if prev['sma_20'] >= prev['sma_50'] and last['sma_20'] < last['sma_50']:
            return {'side': 'SELL', 'confidence': 0.70}
        
        return None
    
    @staticmethod
    def bollinger_breakout(df: pd.DataFrame) -> Optional[Dict]:
        """Bollinger Bands Breakout"""
        bb = ta.volatility.BollingerBands(df['close'], window=20, window_dev=2)
        df['bb_upper'] = bb.bollinger_hband()
        df['bb_lower'] = bb.bollinger_lband()
        df['bb_mid'] = bb.bollinger_mavg()
        
        last = df.iloc[-1]
        prev = df.iloc[-2]
        
        if prev['close'] <= prev['bb_upper'] and last['close'] > last['bb_upper']:
            return {'side': 'BUY', 'confidence': 0.65}
        
        if prev['close'] >= prev['bb_lower'] and last['close'] < last['bb_lower']:
            return {'side': 'SELL', 'confidence': 0.65}
        
        return None
    
    @staticmethod
    def stochastic(df: pd.DataFrame) -> Optional[Dict]:
        """Stochastic Oscillator"""
        stoch = ta.momentum.StochasticOscillator(df['high'], df['low'], df['close'])
        df['stoch_k'] = stoch.stoch()
        df['stoch_d'] = stoch.stoch_signal()
        
        last = df.iloc[-1]
        
        if last['stoch_k'] < 20 and last['stoch_k'] > last['stoch_d']:
            return {'side': 'BUY', 'confidence': 0.60}
        
        if last['stoch_k'] > 80 and last['stoch_k'] < last['stoch_d']:
            return {'side': 'SELL', 'confidence': 0.60}
        
        return None
    
    @staticmethod
    def mean_reversion(df: pd.DataFrame) -> Optional[Dict]:
        """Mean Reversion Strategy"""
        df['sma_20'] = ta.trend.SMAIndicator(df['close'], window=20).sma_indicator()
        df['std'] = df['close'].rolling(window=20).std()
        df['zscore'] = (df['close'] - df['sma_20']) / df['std']
        
        last = df.iloc[-1]
        
        if last['zscore'] < -2:
            return {'side': 'BUY', 'confidence': 0.68}
        
        if last['zscore'] > 2:
            return {'side': 'SELL', 'confidence': 0.68}
        
        return None

def analyze_strategy(strategy_type: StrategyType, df: pd.DataFrame) -> Optional[Dict]:
    """Run strategy analysis"""
    strategies = TradingStrategies()
    
    if strategy_type == StrategyType.RSI_MACD_EMA:
        return strategies.rsi_macd_ema(df)
    elif strategy_type == StrategyType.MA_CROSSOVER:
        return strategies.ma_crossover(df)
    elif strategy_type == StrategyType.BOLLINGER_BREAKOUT:
        return strategies.bollinger_breakout(df)
    elif strategy_type == StrategyType.STOCHASTIC:
        return strategies.stochastic(df)
    elif strategy_type == StrategyType.MEAN_REVERSION:
        return strategies.mean_reversion(df)
    else:
        # Simulate random signals for other strategies
        if random.random() < 0.05:
            return {
                'side': random.choice(['BUY', 'SELL']),
                'confidence': round(random.uniform(0.55, 0.85), 2)
            }
    return None

# ===================== API ROUTES =====================

@api_router.get("/")
async def root():
    return {"message": "MT4 Algo Trading Bot API", "status": "running"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Market Data
@api_router.get("/market/prices")
async def get_market_prices():
    """Get current market prices for all symbols"""
    prices = []
    for symbol in SYMBOLS:
        base = BASE_PRICES[symbol]
        pip = PIP_VALUES[symbol]
        change = random.gauss(0, pip * 20)
        current_prices[symbol] = round(base + change, 5)
        
        daily_change = round(random.uniform(-2, 2), 2)
        prices.append({
            "symbol": symbol,
            "bid": round(current_prices[symbol] - pip, 5),
            "ask": round(current_prices[symbol] + pip, 5),
            "spread": round(pip * 2, 5),
            "change": daily_change,
            "change_pct": round(daily_change / 100, 4)
        })
    return prices

@api_router.get("/market/candles/{symbol}")
async def get_candles(symbol: str, timeframe: TimeFrame = TimeFrame.H1, count: int = 100):
    """Get OHLCV candles for a symbol"""
    if symbol not in SYMBOLS:
        raise HTTPException(status_code=404, detail="Symbol not found")
    
    df = TradingStrategies.generate_candles(symbol, count)
    return df.to_dict('records')

# Strategies
@api_router.get("/strategies", response_model=List[Strategy])
async def get_strategies():
    """Get all trading strategies"""
    strategies = await db.strategies.find({}, {"_id": 0}).to_list(100)
    
    if not strategies:
        # Initialize default strategies
        default_strategies = [
            Strategy(name="RSI + MACD + EMA", type=StrategyType.RSI_MACD_EMA, 
                    description="Combine RSI, MACD histogram, and EMA crossovers for high-probability scalping entries",
                    timeframes=[TimeFrame.M5, TimeFrame.M15], symbols=SYMBOLS),
            Strategy(name="Moving Average Crossover", type=StrategyType.MA_CROSSOVER,
                    description="Classic golden/death cross strategy using SMA 20/50",
                    timeframes=[TimeFrame.H1, TimeFrame.H4], symbols=SYMBOLS),
            Strategy(name="Bollinger Breakout", type=StrategyType.BOLLINGER_BREAKOUT,
                    description="Trade breakouts from Bollinger Bands with momentum confirmation",
                    timeframes=[TimeFrame.M15, TimeFrame.H1], symbols=SYMBOLS),
            Strategy(name="RSI Divergence", type=StrategyType.RSI_DIVERGENCE,
                    description="Detect bullish/bearish divergences between price and RSI",
                    timeframes=[TimeFrame.H1, TimeFrame.H4], symbols=SYMBOLS),
            Strategy(name="MACD Histogram", type=StrategyType.MACD_HISTOGRAM,
                    description="Trade MACD histogram reversals and zero-line crosses",
                    timeframes=[TimeFrame.M15, TimeFrame.H1], symbols=SYMBOLS),
            Strategy(name="Stochastic Oscillator", type=StrategyType.STOCHASTIC,
                    description="Overbought/oversold signals with %K/%D crossovers",
                    timeframes=[TimeFrame.M5, TimeFrame.M15], symbols=SYMBOLS),
            Strategy(name="Ichimoku Cloud", type=StrategyType.ICHIMOKU,
                    description="Full Ichimoku analysis including cloud, kijun, and chikou confirmations",
                    timeframes=[TimeFrame.H4, TimeFrame.D1], symbols=SYMBOLS),
            Strategy(name="Support/Resistance", type=StrategyType.SUPPORT_RESISTANCE,
                    description="Price action trading at key support and resistance levels",
                    timeframes=[TimeFrame.H1, TimeFrame.H4], symbols=SYMBOLS),
            Strategy(name="Scalping EMA 9/21", type=StrategyType.SCALPING_EMA,
                    description="Fast EMA crossover for quick scalping entries on lower timeframes",
                    timeframes=[TimeFrame.M1, TimeFrame.M5], symbols=SYMBOLS),
            Strategy(name="Mean Reversion", type=StrategyType.MEAN_REVERSION,
                    description="Z-score based mean reversion when price deviates from moving average",
                    timeframes=[TimeFrame.H1, TimeFrame.H4], symbols=SYMBOLS),
        ]
        
        for s in default_strategies:
            doc = s.model_dump()
            await db.strategies.insert_one(doc)
        
        return default_strategies
    
    return [Strategy(**s) for s in strategies]

@api_router.put("/strategies/{strategy_id}")
async def update_strategy(strategy_id: str, update: Dict[str, Any]):
    """Update strategy settings"""
    result = await db.strategies.update_one(
        {"id": strategy_id},
        {"$set": update}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Strategy not found")
    return {"success": True}

@api_router.post("/strategies/{strategy_id}/toggle")
async def toggle_strategy(strategy_id: str):
    """Toggle strategy enabled/disabled"""
    strategy = await db.strategies.find_one({"id": strategy_id}, {"_id": 0})
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategy not found")
    
    new_status = not strategy.get('enabled', True)
    await db.strategies.update_one(
        {"id": strategy_id},
        {"$set": {"enabled": new_status}}
    )
    return {"enabled": new_status}

# Signals
@api_router.get("/signals", response_model=List[Signal])
async def get_signals(limit: int = 20):
    """Get recent trading signals"""
    signals = await db.signals.find({}, {"_id": 0}).sort("timestamp", -1).to_list(limit)
    return [Signal(**s) for s in signals]

@api_router.post("/signals/generate")
async def generate_signals():
    """Generate new signals based on active strategies"""
    strategies = await db.strategies.find({"enabled": True}, {"_id": 0}).to_list(100)
    new_signals = []
    
    for strategy in strategies:
        for symbol in strategy.get('symbols', SYMBOLS):
            for tf in strategy.get('timeframes', [TimeFrame.H1]):
                df = TradingStrategies.generate_candles(symbol, 100)
                result = analyze_strategy(StrategyType(strategy['type']), df)
                
                if result:
                    price = current_prices.get(symbol, BASE_PRICES[symbol])
                    pip = PIP_VALUES[symbol]
                    sl_pips = strategy.get('stop_loss_pips', 30)
                    tp_pips = strategy.get('take_profit_pips', 60)
                    
                    if result['side'] == 'BUY':
                        sl = price - (sl_pips * pip)
                        tp = price + (tp_pips * pip)
                    else:
                        sl = price + (sl_pips * pip)
                        tp = price - (tp_pips * pip)
                    
                    signal = Signal(
                        symbol=symbol,
                        side=TradeSide(result['side']),
                        strategy=strategy['name'],
                        timeframe=TimeFrame(tf),
                        entry_price=round(price, 5),
                        stop_loss=round(sl, 5),
                        take_profit=round(tp, 5),
                        confidence=result['confidence']
                    )
                    
                    doc = signal.model_dump()
                    await db.signals.insert_one(doc)
                    new_signals.append(signal)
    
    return new_signals

# Trades
@api_router.get("/trades", response_model=List[Trade])
async def get_trades(status: Optional[TradeStatus] = None):
    """Get trades, optionally filtered by status"""
    query = {}
    if status:
        query["status"] = status.value
    
    trades = await db.trades.find(query, {"_id": 0}).sort("opened_at", -1).to_list(100)
    return [Trade(**t) for t in trades]

@api_router.post("/trades")
async def create_trade(signal_id: str):
    """Create a trade from a signal"""
    signal = await db.signals.find_one({"id": signal_id}, {"_id": 0})
    if not signal:
        raise HTTPException(status_code=404, detail="Signal not found")
    
    trade = Trade(
        symbol=signal['symbol'],
        side=TradeSide(signal['side']),
        entry_price=signal['entry_price'],
        current_price=signal['entry_price'],
        stop_loss=signal['stop_loss'],
        take_profit=signal['take_profit'],
        lot_size=0.01,
        strategy_name=signal['strategy'],
        timeframe=TimeFrame(signal['timeframe'])
    )
    
    doc = trade.model_dump()
    await db.trades.insert_one(doc)
    
    global account_info
    account_info.total_trades += 1
    
    return trade

@api_router.post("/trades/{trade_id}/close")
async def close_trade(trade_id: str):
    """Close an open trade"""
    trade = await db.trades.find_one({"id": trade_id}, {"_id": 0})
    if not trade:
        raise HTTPException(status_code=404, detail="Trade not found")
    
    if trade['status'] != TradeStatus.OPEN.value:
        raise HTTPException(status_code=400, detail="Trade already closed")
    
    current = current_prices.get(trade['symbol'], trade['entry_price'])
    pip = PIP_VALUES[trade['symbol']]
    
    if trade['side'] == TradeSide.BUY.value:
        pnl = (current - trade['entry_price']) / pip * 10 * trade['lot_size']
    else:
        pnl = (trade['entry_price'] - current) / pip * 10 * trade['lot_size']
    
    pnl = round(pnl, 2)
    
    await db.trades.update_one(
        {"id": trade_id},
        {"$set": {
            "status": TradeStatus.CLOSED.value,
            "current_price": current,
            "pnl": pnl,
            "closed_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    global account_info
    account_info.balance += pnl
    account_info.equity = account_info.balance
    account_info.profit += pnl
    account_info.today_pnl += pnl
    if pnl > 0:
        account_info.winning_trades += 1
    else:
        account_info.losing_trades += 1
    
    return {"success": True, "pnl": pnl}

# Account
@api_router.get("/account", response_model=AccountInfo)
async def get_account():
    """Get account information"""
    # Update equity based on open positions
    open_trades = await db.trades.find({"status": TradeStatus.OPEN.value}, {"_id": 0}).to_list(100)
    
    floating_pnl = 0
    for trade in open_trades:
        current = current_prices.get(trade['symbol'], trade['entry_price'])
        pip = PIP_VALUES[trade['symbol']]
        
        if trade['side'] == TradeSide.BUY.value:
            pnl = (current - trade['entry_price']) / pip * 10 * trade['lot_size']
        else:
            pnl = (trade['entry_price'] - current) / pip * 10 * trade['lot_size']
        
        floating_pnl += pnl
    
    account_info.equity = account_info.balance + floating_pnl
    account_info.profit = floating_pnl
    
    return account_info

# MT4 Config
@api_router.get("/mt4/config", response_model=MT4Config)
async def get_mt4_config():
    """Get MT4 configuration"""
    config = await db.mt4_config.find_one({"id": "default"}, {"_id": 0})
    if not config:
        config = MT4Config()
        await db.mt4_config.insert_one(config.model_dump())
    return MT4Config(**config) if isinstance(config, dict) else config

@api_router.post("/mt4/config")
async def update_mt4_config(config: MT4Config):
    """Update MT4 configuration"""
    await db.mt4_config.update_one(
        {"id": "default"},
        {"$set": config.model_dump()},
        upsert=True
    )
    return {"success": True}

@api_router.post("/mt4/connect")
async def connect_mt4():
    """Simulate MT4 connection"""
    await db.mt4_config.update_one(
        {"id": "default"},
        {"$set": {
            "connected": True,
            "last_heartbeat": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    return {"connected": True, "message": "Connected to MT4 (Simulation Mode)"}

@api_router.post("/mt4/disconnect")
async def disconnect_mt4():
    """Disconnect from MT4"""
    await db.mt4_config.update_one(
        {"id": "default"},
        {"$set": {"connected": False}}
    )
    return {"connected": False}

# WebSocket for real-time updates
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    
    try:
        while True:
            # Send price updates
            prices = []
            for symbol in SYMBOLS:
                base = BASE_PRICES[symbol]
                pip = PIP_VALUES[symbol]
                change = random.gauss(0, pip * 10)
                current_prices[symbol] = round(base + change, 5)
                
                prices.append({
                    "symbol": symbol,
                    "bid": round(current_prices[symbol] - pip, 5),
                    "ask": round(current_prices[symbol] + pip, 5),
                    "change": round(random.uniform(-1, 1), 2)
                })
            
            await websocket.send_json({"type": "prices", "data": prices})
            await asyncio.sleep(1)
    except WebSocketDisconnect:
        active_connections.remove(websocket)

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
