from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid


class SignalType(str, Enum):
    BUY = "BUY"
    SELL = "SELL"
    HOLD = "HOLD"


class TradingStyle(str, Enum):
    SCALP = "SCALP"
    DAY = "DAY"
    SWING = "SWING"


class Timeframe(str, Enum):
    M1 = "M1"
    M5 = "M5"
    M15 = "M15"
    M30 = "M30"
    H1 = "H1"
    H4 = "H4"
    D1 = "D1"


# Trading Pairs
TRADING_PAIRS = ["EURUSD", "GBPUSD", "USDCHF", "USDJPY", "XAUUSD", "BTCUSD"]


class BrainVote(BaseModel):
    model_config = ConfigDict(extra="ignore")
    brain_id: int
    brain_name: str
    signal: SignalType
    confidence: float = Field(ge=0, le=100)
    reasoning: str


class TradingSignal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    pair: str
    signal: SignalType
    price: float
    take_profit: float
    stop_loss: float
    lot_size: float
    confidence: float
    brain_votes: List[BrainVote]
    strategy_name: str
    trading_style: TradingStyle
    timeframe: Timeframe
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Trade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    signal_id: str
    pair: str
    type: SignalType
    entry_price: float
    current_price: Optional[float] = None
    take_profit: float
    stop_loss: float
    lot_size: float
    profit_loss: float = 0.0
    profit_pips: float = 0.0
    status: str = "OPEN"
    opened_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    closed_at: Optional[datetime] = None


class StrategyPerformance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    strategy_name: str
    total_trades: int = 0
    winning_trades: int = 0
    losing_trades: int = 0
    win_rate: float = 0.0
    total_profit: float = 0.0
    max_drawdown: float = 0.0
    avg_profit_per_trade: float = 0.0


class BrainStatus(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: int
    name: str
    type: str
    status: str = "ACTIVE"
    accuracy: float = 0.0
    last_signal: Optional[SignalType] = None
    signals_today: int = 0


class RiskSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    risk_per_trade: float = Field(default=2.0, ge=0.1, le=10.0)
    max_daily_loss: float = Field(default=5.0, ge=1.0, le=20.0)
    max_open_trades: int = Field(default=5, ge=1, le=20)
    enabled_pairs: List[str] = Field(default_factory=lambda: TRADING_PAIRS.copy())
    enabled_strategies: List[str] = Field(default_factory=list)
    trading_styles: List[TradingStyle] = Field(default_factory=lambda: [TradingStyle.SCALP, TradingStyle.DAY, TradingStyle.SWING])


class SentimentAnalysis(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    pair: str
    sentiment: str
    score: float
    summary: str
    key_factors: List[str]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class MarketData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    pair: str
    bid: float
    ask: float
    spread: float
    high: float
    low: float
    volume: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
