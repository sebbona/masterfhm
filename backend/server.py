from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Query
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
import json
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Dict, Optional, Set
import uuid
from datetime import datetime, timezone, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Import models and services
from models.schemas import (
    SignalType, TradingStyle, Timeframe, TRADING_PAIRS,
    TradingSignal, Trade, StrategyPerformance, BrainStatus,
    RiskSettings, SentimentAnalysis, MarketData, BrainVote
)
from brains.six_brain_system import six_brain_system
from services.market_data_service import market_data_service
from services.sentiment_service import sentiment_service
from socket_server.mt4_socket import mt4_socket_server

# Create the main app
app = FastAPI(title="MT4 AI Trading System", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# WebSocket connections
websocket_clients: Set[WebSocket] = set()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ==================== Pydantic Models ====================

class RiskSettingsUpdate(BaseModel):
    risk_per_trade: Optional[float] = None
    max_daily_loss: Optional[float] = None
    max_open_trades: Optional[int] = None
    enabled_pairs: Optional[List[str]] = None
    enabled_strategies: Optional[List[str]] = None
    trading_styles: Optional[List[str]] = None


class TradeCreate(BaseModel):
    signal_id: str
    pair: str
    type: str
    entry_price: float
    take_profit: float
    stop_loss: float
    lot_size: float


class TradeUpdate(BaseModel):
    current_price: Optional[float] = None
    profit_loss: Optional[float] = None
    profit_pips: Optional[float] = None
    status: Optional[str] = None


# ==================== Helper Functions ====================

async def broadcast_to_websockets(message: dict):
    """Broadcast message to all connected WebSocket clients"""
    disconnected = set()
    for ws in websocket_clients:
        try:
            await ws.send_json(message)
        except:
            disconnected.add(ws)
    
    for ws in disconnected:
        websocket_clients.discard(ws)


async def generate_and_broadcast_signals():
    """Background task to generate signals periodically"""
    while True:
        try:
            for pair in TRADING_PAIRS:
                # Get technical data
                data = market_data_service.get_technical_data(pair)
                
                # Get sentiment
                try:
                    sentiment = await sentiment_service.analyze_sentiment(pair)
                    data["sentiment"] = sentiment.sentiment
                    data["sentiment_score"] = sentiment.score
                except:
                    pass
                
                # Get signal from 6-brain system
                signal, votes = await six_brain_system.get_consensus_signal(pair, data)
                
                # Store signal in database
                signal_dict = signal.model_dump()
                signal_dict['timestamp'] = signal_dict['timestamp'].isoformat()
                signal_dict['brain_votes'] = [v.model_dump() for v in votes]
                await db.signals.update_one(
                    {"pair": pair},
                    {"$set": signal_dict},
                    upsert=True
                )
                
                # Broadcast to WebSocket clients
                await broadcast_to_websockets({
                    "type": "SIGNAL",
                    "data": signal_dict
                })
                
                # Broadcast to MT4 EAs
                if signal.signal != SignalType.HOLD:
                    await mt4_socket_server.broadcast_signal({
                        "pair": signal.pair,
                        "signal": signal.signal.value,
                        "price": signal.price,
                        "take_profit": signal.take_profit,
                        "stop_loss": signal.stop_loss,
                        "lot_size": signal.lot_size,
                        "confidence": signal.confidence
                    })
            
            # Wait before next cycle
            await asyncio.sleep(5)
            
        except Exception as e:
            logger.error(f"Signal generation error: {e}")
            await asyncio.sleep(5)


async def update_market_data():
    """Background task to update market data"""
    while True:
        try:
            market_update = {}
            for pair in TRADING_PAIRS:
                data = market_data_service.simulate_tick(pair)
                market_update[pair] = {
                    "bid": data.bid,
                    "ask": data.ask,
                    "spread": data.spread,
                    "high": data.high,
                    "low": data.low
                }
            
            await broadcast_to_websockets({
                "type": "MARKET_DATA",
                "data": market_update
            })
            
            await asyncio.sleep(1)
            
        except Exception as e:
            logger.error(f"Market data update error: {e}")
            await asyncio.sleep(1)


# ==================== Startup/Shutdown Events ====================

@app.on_event("startup")
async def startup_event():
    """Start background tasks on startup"""
    # Start signal generation task
    asyncio.create_task(generate_and_broadcast_signals())
    
    # Start market data update task
    asyncio.create_task(update_market_data())
    
    # Initialize risk settings if not exists
    existing = await db.settings.find_one({"type": "risk"}, {"_id": 0})
    if not existing:
        default_settings = RiskSettings()
        settings_dict = default_settings.model_dump()
        settings_dict['type'] = 'risk'
        settings_dict['trading_styles'] = [s.value for s in settings_dict['trading_styles']]
        await db.settings.insert_one(settings_dict)
    
    logger.info("MT4 AI Trading System started")


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    await mt4_socket_server.stop()
    client.close()
    logger.info("MT4 AI Trading System stopped")


# ==================== WebSocket Endpoint ====================

@api_router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    await websocket.accept()
    websocket_clients.add(websocket)
    logger.info(f"WebSocket client connected. Total: {len(websocket_clients)}")
    
    try:
        while True:
            # Keep connection alive and handle incoming messages
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
                msg_type = message.get("type")
                
                if msg_type == "PING":
                    await websocket.send_json({"type": "PONG"})
                    
            except json.JSONDecodeError:
                pass
                
    except WebSocketDisconnect:
        pass
    finally:
        websocket_clients.discard(websocket)
        logger.info(f"WebSocket client disconnected. Total: {len(websocket_clients)}")


# ==================== API Endpoints ====================

@api_router.get("/")
async def root():
    return {"message": "MT4 AI Trading System API", "version": "1.0.0"}


@api_router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "websocket_clients": len(websocket_clients),
        "mt4_socket": mt4_socket_server.get_status()
    }


# ==================== Brain Status ====================

@api_router.get("/brains", response_model=List[BrainStatus])
async def get_brain_status():
    """Get status of all 6 brains"""
    return six_brain_system.get_all_brain_status()


# ==================== Signals ====================

@api_router.get("/signals")
async def get_all_signals():
    """Get latest signals for all pairs"""
    signals = await db.signals.find({}, {"_id": 0}).to_list(100)
    return signals


@api_router.get("/signals/{pair}")
async def get_signal(pair: str):
    """Get latest signal for a specific pair"""
    if pair not in TRADING_PAIRS:
        raise HTTPException(status_code=400, detail=f"Invalid pair: {pair}")
    
    signal = await db.signals.find_one({"pair": pair}, {"_id": 0})
    if not signal:
        raise HTTPException(status_code=404, detail="Signal not found")
    
    return signal


@api_router.post("/signals/generate/{pair}")
async def generate_signal(pair: str):
    """Manually generate a new signal for a pair"""
    if pair not in TRADING_PAIRS:
        raise HTTPException(status_code=400, detail=f"Invalid pair: {pair}")
    
    data = market_data_service.get_technical_data(pair)
    
    try:
        sentiment = await sentiment_service.analyze_sentiment(pair)
        data["sentiment"] = sentiment.sentiment
        data["sentiment_score"] = sentiment.score
    except:
        pass
    
    signal, votes = await six_brain_system.get_consensus_signal(pair, data)
    
    signal_dict = signal.model_dump()
    signal_dict['timestamp'] = signal_dict['timestamp'].isoformat()
    signal_dict['brain_votes'] = [v.model_dump() for v in votes]
    
    await db.signals.update_one(
        {"pair": pair},
        {"$set": signal_dict},
        upsert=True
    )
    
    return signal_dict


# ==================== Market Data ====================

@api_router.get("/market")
async def get_market_data():
    """Get current market data for all pairs"""
    data = {}
    for pair in TRADING_PAIRS:
        market = market_data_service.simulate_tick(pair)
        data[pair] = {
            "bid": market.bid,
            "ask": market.ask,
            "spread": market.spread,
            "high": market.high,
            "low": market.low,
            "volume": market.volume
        }
    return data


@api_router.get("/market/{pair}")
async def get_pair_market_data(pair: str):
    """Get market data for a specific pair"""
    if pair not in TRADING_PAIRS:
        raise HTTPException(status_code=400, detail=f"Invalid pair: {pair}")
    
    market = market_data_service.simulate_tick(pair)
    return {
        "pair": pair,
        "bid": market.bid,
        "ask": market.ask,
        "spread": market.spread,
        "high": market.high,
        "low": market.low,
        "volume": market.volume,
        "timestamp": market.timestamp.isoformat()
    }


@api_router.get("/market/{pair}/candles")
async def get_candles(
    pair: str,
    timeframe: str = "H1",
    count: int = Query(default=100, le=500)
):
    """Get candle data for charts"""
    if pair not in TRADING_PAIRS:
        raise HTTPException(status_code=400, detail=f"Invalid pair: {pair}")
    
    try:
        tf = Timeframe(timeframe)
    except ValueError:
        tf = Timeframe.H1
    
    candles = market_data_service.get_candle_data(pair, tf, count)
    return candles


# ==================== Trades ====================

@api_router.get("/trades")
async def get_trades(
    status: Optional[str] = None,
    pair: Optional[str] = None,
    limit: int = Query(default=100, le=1000)
):
    """Get trade history"""
    query = {}
    if status:
        query["status"] = status
    if pair:
        query["pair"] = pair
    
    trades = await db.trades.find(query, {"_id": 0}).sort("opened_at", -1).to_list(limit)
    return trades


@api_router.post("/trades")
async def create_trade(trade: TradeCreate):
    """Create a new trade"""
    trade_obj = Trade(
        signal_id=trade.signal_id,
        pair=trade.pair,
        type=SignalType(trade.type),
        entry_price=trade.entry_price,
        current_price=trade.entry_price,
        take_profit=trade.take_profit,
        stop_loss=trade.stop_loss,
        lot_size=trade.lot_size
    )
    
    trade_dict = trade_obj.model_dump()
    trade_dict['opened_at'] = trade_dict['opened_at'].isoformat()
    trade_dict['type'] = trade_dict['type'].value
    
    await db.trades.insert_one(trade_dict)
    
    # Broadcast new trade
    await broadcast_to_websockets({
        "type": "NEW_TRADE",
        "data": trade_dict
    })
    
    return trade_dict


@api_router.patch("/trades/{trade_id}")
async def update_trade(trade_id: str, update: TradeUpdate):
    """Update a trade"""
    update_dict = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if update_dict.get("status") == "CLOSED":
        update_dict["closed_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.trades.update_one(
        {"id": trade_id},
        {"$set": update_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Trade not found")
    
    updated = await db.trades.find_one({"id": trade_id}, {"_id": 0})
    return updated


@api_router.delete("/trades/{trade_id}")
async def close_trade(trade_id: str, profit_loss: float = 0):
    """Close a trade"""
    result = await db.trades.update_one(
        {"id": trade_id},
        {
            "$set": {
                "status": "CLOSED",
                "profit_loss": profit_loss,
                "closed_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Trade not found")
    
    return {"message": "Trade closed", "trade_id": trade_id}


# ==================== Performance & Analytics ====================

@api_router.get("/performance")
async def get_performance():
    """Get overall trading performance"""
    trades = await db.trades.find({}, {"_id": 0}).to_list(10000)
    
    total_trades = len(trades)
    closed_trades = [t for t in trades if t.get("status") == "CLOSED"]
    open_trades = [t for t in trades if t.get("status") == "OPEN"]
    
    winning = [t for t in closed_trades if t.get("profit_loss", 0) > 0]
    losing = [t for t in closed_trades if t.get("profit_loss", 0) < 0]
    
    total_profit = sum(t.get("profit_loss", 0) for t in closed_trades)
    
    win_rate = (len(winning) / len(closed_trades) * 100) if closed_trades else 0
    
    # Calculate by pair
    pair_performance = {}
    for pair in TRADING_PAIRS:
        pair_trades = [t for t in closed_trades if t.get("pair") == pair]
        pair_winning = [t for t in pair_trades if t.get("profit_loss", 0) > 0]
        pair_performance[pair] = {
            "total": len(pair_trades),
            "winning": len(pair_winning),
            "losing": len(pair_trades) - len(pair_winning),
            "profit": sum(t.get("profit_loss", 0) for t in pair_trades),
            "win_rate": (len(pair_winning) / len(pair_trades) * 100) if pair_trades else 0
        }
    
    return {
        "total_trades": total_trades,
        "open_trades": len(open_trades),
        "closed_trades": len(closed_trades),
        "winning_trades": len(winning),
        "losing_trades": len(losing),
        "win_rate": round(win_rate, 2),
        "total_profit": round(total_profit, 2),
        "by_pair": pair_performance
    }


@api_router.get("/performance/daily")
async def get_daily_performance(days: int = Query(default=30, le=365)):
    """Get daily performance history"""
    start_date = datetime.now(timezone.utc) - timedelta(days=days)
    
    trades = await db.trades.find(
        {"status": "CLOSED"},
        {"_id": 0}
    ).to_list(10000)
    
    # Group by date
    daily = {}
    for i in range(days):
        date = (datetime.now(timezone.utc) - timedelta(days=i)).strftime("%Y-%m-%d")
        daily[date] = {"profit": 0, "trades": 0, "winning": 0}
    
    for trade in trades:
        closed_at = trade.get("closed_at", "")
        if isinstance(closed_at, str) and closed_at:
            date = closed_at[:10]
            if date in daily:
                daily[date]["profit"] += trade.get("profit_loss", 0)
                daily[date]["trades"] += 1
                if trade.get("profit_loss", 0) > 0:
                    daily[date]["winning"] += 1
    
    # Convert to sorted list
    result = []
    for date in sorted(daily.keys()):
        data = daily[date]
        result.append({
            "date": date,
            "profit": round(data["profit"], 2),
            "trades": data["trades"],
            "win_rate": round((data["winning"] / data["trades"] * 100) if data["trades"] else 0, 2)
        })
    
    return result


# ==================== Settings ====================

@api_router.get("/settings/risk")
async def get_risk_settings():
    """Get risk management settings"""
    settings = await db.settings.find_one({"type": "risk"}, {"_id": 0})
    if not settings:
        default = RiskSettings()
        return default.model_dump()
    return settings


@api_router.patch("/settings/risk")
async def update_risk_settings(update: RiskSettingsUpdate):
    """Update risk management settings"""
    update_dict = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if update_dict:
        await db.settings.update_one(
            {"type": "risk"},
            {"$set": update_dict},
            upsert=True
        )
    
    settings = await db.settings.find_one({"type": "risk"}, {"_id": 0})
    return settings


# ==================== Sentiment ====================

@api_router.get("/sentiment")
async def get_all_sentiment():
    """Get sentiment analysis for all pairs"""
    sentiments = await sentiment_service.get_all_sentiments()
    return {pair: s.model_dump() for pair, s in sentiments.items()}


@api_router.get("/sentiment/{pair}")
async def get_pair_sentiment(pair: str):
    """Get sentiment analysis for a specific pair"""
    if pair not in TRADING_PAIRS:
        raise HTTPException(status_code=400, detail=f"Invalid pair: {pair}")
    
    sentiment = await sentiment_service.analyze_sentiment(pair)
    return sentiment.model_dump()


# ==================== Strategies ====================

@api_router.get("/strategies")
async def get_strategies():
    """Get list of all trading strategies"""
    from strategies.trading_strategies import get_all_strategies
    strategies = get_all_strategies()
    return [
        {
            "name": s.name,
            "style": s.style.value,
            "accuracy": s.accuracy
        }
        for s in strategies
    ]


# ==================== MT4 Socket Status ====================

@api_router.get("/mt4/status")
async def get_mt4_status():
    """Get MT4 socket server status"""
    return mt4_socket_server.get_status()


# ==================== Download EA File ====================

@api_router.get("/mt4/download-ea")
async def download_ea():
    """Download the MT4 Expert Advisor file"""
    ea_path = ROOT_DIR / "mt4_ea" / "SixBrainEA.mq4"
    if not ea_path.exists():
        raise HTTPException(status_code=404, detail="EA file not found")
    
    return FileResponse(
        path=str(ea_path),
        filename="SixBrainEA.mq4",
        media_type="application/octet-stream"
    )


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
