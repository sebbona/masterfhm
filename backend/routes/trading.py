"""
E.V.E AI Assistant - Trading Tools (Technical Analysis)
Outils d'analyse technique avancée
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import logging
import math

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/trading", tags=["trading"])


# ============================================================
# Technical Indicators
# ============================================================

class PriceData(BaseModel):
    """Historical price data"""
    prices: List[float]  # Close prices
    highs: Optional[List[float]] = None
    lows: Optional[List[float]] = None
    volumes: Optional[List[float]] = None


class IndicatorResult(BaseModel):
    """Result of technical indicator calculation"""
    name: str
    values: List[float]
    signal: str  # BUY, SELL, NEUTRAL
    description: str


@router.post("/indicators/sma")
async def calculate_sma(data: PriceData, period: int = 20):
    """
    Simple Moving Average (SMA)
    Moyenne mobile simple
    """
    if len(data.prices) < period:
        raise HTTPException(status_code=400, detail=f"Need at least {period} prices")
    
    sma_values = []
    for i in range(len(data.prices) - period + 1):
        window = data.prices[i:i + period]
        sma_values.append(sum(window) / period)
    
    current_price = data.prices[-1]
    current_sma = sma_values[-1]
    
    if current_price > current_sma * 1.02:
        signal = "BUY"
        description = f"Prix au-dessus de la SMA{period} (+{((current_price/current_sma)-1)*100:.1f}%)"
    elif current_price < current_sma * 0.98:
        signal = "SELL"
        description = f"Prix en-dessous de la SMA{period} ({((current_price/current_sma)-1)*100:.1f}%)"
    else:
        signal = "NEUTRAL"
        description = f"Prix proche de la SMA{period}"
    
    return IndicatorResult(
        name=f"SMA{period}",
        values=sma_values,
        signal=signal,
        description=description
    )


@router.post("/indicators/ema")
async def calculate_ema(data: PriceData, period: int = 20):
    """
    Exponential Moving Average (EMA)
    Moyenne mobile exponentielle
    """
    if len(data.prices) < period:
        raise HTTPException(status_code=400, detail=f"Need at least {period} prices")
    
    multiplier = 2 / (period + 1)
    ema_values = [sum(data.prices[:period]) / period]  # Start with SMA
    
    for price in data.prices[period:]:
        ema = (price * multiplier) + (ema_values[-1] * (1 - multiplier))
        ema_values.append(ema)
    
    current_price = data.prices[-1]
    current_ema = ema_values[-1]
    
    if current_price > current_ema * 1.02:
        signal = "BUY"
    elif current_price < current_ema * 0.98:
        signal = "SELL"
    else:
        signal = "NEUTRAL"
    
    return IndicatorResult(
        name=f"EMA{period}",
        values=ema_values,
        signal=signal,
        description=f"EMA{period}: {current_ema:.2f}"
    )


@router.post("/indicators/rsi")
async def calculate_rsi(data: PriceData, period: int = 14):
    """
    Relative Strength Index (RSI)
    Indice de force relative
    """
    if len(data.prices) < period + 1:
        raise HTTPException(status_code=400, detail=f"Need at least {period + 1} prices")
    
    # Calculate price changes
    changes = [data.prices[i] - data.prices[i-1] for i in range(1, len(data.prices))]
    
    gains = [max(0, c) for c in changes]
    losses = [abs(min(0, c)) for c in changes]
    
    # Initial averages
    avg_gain = sum(gains[:period]) / period
    avg_loss = sum(losses[:period]) / period
    
    rsi_values = []
    
    for i in range(period, len(changes)):
        avg_gain = (avg_gain * (period - 1) + gains[i]) / period
        avg_loss = (avg_loss * (period - 1) + losses[i]) / period
        
        if avg_loss == 0:
            rsi = 100
        else:
            rs = avg_gain / avg_loss
            rsi = 100 - (100 / (1 + rs))
        
        rsi_values.append(rsi)
    
    current_rsi = rsi_values[-1] if rsi_values else 50
    
    if current_rsi < 30:
        signal = "BUY"
        description = f"RSI survendu ({current_rsi:.1f}) - potentiel rebond"
    elif current_rsi > 70:
        signal = "SELL"
        description = f"RSI suracheté ({current_rsi:.1f}) - potentielle correction"
    else:
        signal = "NEUTRAL"
        description = f"RSI neutre ({current_rsi:.1f})"
    
    return IndicatorResult(
        name=f"RSI{period}",
        values=rsi_values,
        signal=signal,
        description=description
    )


@router.post("/indicators/macd")
async def calculate_macd(data: PriceData, fast: int = 12, slow: int = 26, signal_period: int = 9):
    """
    Moving Average Convergence Divergence (MACD)
    """
    if len(data.prices) < slow + signal_period:
        raise HTTPException(status_code=400, detail=f"Need at least {slow + signal_period} prices")
    
    # Calculate EMAs
    def ema(prices, period):
        multiplier = 2 / (period + 1)
        ema_vals = [sum(prices[:period]) / period]
        for price in prices[period:]:
            ema_vals.append((price * multiplier) + (ema_vals[-1] * (1 - multiplier)))
        return ema_vals
    
    ema_fast = ema(data.prices, fast)
    ema_slow = ema(data.prices, slow)
    
    # Align lengths
    min_len = min(len(ema_fast), len(ema_slow))
    ema_fast = ema_fast[-min_len:]
    ema_slow = ema_slow[-min_len:]
    
    # MACD line
    macd_line = [f - s for f, s in zip(ema_fast, ema_slow)]
    
    # Signal line
    signal_line = ema(macd_line, signal_period)
    
    # Histogram
    histogram = [m - s for m, s in zip(macd_line[-len(signal_line):], signal_line)]
    
    current_macd = macd_line[-1]
    current_signal = signal_line[-1]
    current_hist = histogram[-1] if histogram else 0
    
    if current_macd > current_signal and current_hist > 0:
        signal = "BUY"
        description = "MACD croise au-dessus du signal - momentum haussier"
    elif current_macd < current_signal and current_hist < 0:
        signal = "SELL"
        description = "MACD croise en-dessous du signal - momentum baissier"
    else:
        signal = "NEUTRAL"
        description = "MACD en transition"
    
    return {
        "macd_line": macd_line[-20:],
        "signal_line": signal_line[-20:],
        "histogram": histogram[-20:],
        "current": {
            "macd": current_macd,
            "signal": current_signal,
            "histogram": current_hist
        },
        "signal": signal,
        "description": description
    }


@router.post("/indicators/bollinger")
async def calculate_bollinger(data: PriceData, period: int = 20, std_dev: float = 2.0):
    """
    Bollinger Bands
    Bandes de Bollinger
    """
    if len(data.prices) < period:
        raise HTTPException(status_code=400, detail=f"Need at least {period} prices")
    
    # Calculate SMA (middle band)
    sma_values = []
    upper_band = []
    lower_band = []
    
    for i in range(len(data.prices) - period + 1):
        window = data.prices[i:i + period]
        sma = sum(window) / period
        
        # Standard deviation
        variance = sum((p - sma) ** 2 for p in window) / period
        std = math.sqrt(variance)
        
        sma_values.append(sma)
        upper_band.append(sma + (std_dev * std))
        lower_band.append(sma - (std_dev * std))
    
    current_price = data.prices[-1]
    current_upper = upper_band[-1]
    current_lower = lower_band[-1]
    current_middle = sma_values[-1]
    
    # Calculate %B
    percent_b = (current_price - current_lower) / (current_upper - current_lower) if (current_upper - current_lower) > 0 else 0.5
    
    # Bandwidth
    bandwidth = (current_upper - current_lower) / current_middle * 100
    
    if current_price >= current_upper:
        signal = "SELL"
        description = "Prix sur la bande supérieure - potentielle résistance"
    elif current_price <= current_lower:
        signal = "BUY"
        description = "Prix sur la bande inférieure - potentiel support"
    else:
        signal = "NEUTRAL"
        description = f"Prix dans les bandes (%B: {percent_b:.2f})"
    
    return {
        "upper_band": upper_band[-20:],
        "middle_band": sma_values[-20:],
        "lower_band": lower_band[-20:],
        "current": {
            "price": current_price,
            "upper": current_upper,
            "middle": current_middle,
            "lower": current_lower,
            "percent_b": percent_b,
            "bandwidth": bandwidth
        },
        "signal": signal,
        "description": description
    }


# ============================================================
# Analysis Summary
# ============================================================

@router.post("/analyze")
async def full_analysis(data: PriceData):
    """
    Complete technical analysis with multiple indicators
    """
    results = {}
    signals = {"BUY": 0, "SELL": 0, "NEUTRAL": 0}
    
    # Calculate all indicators
    try:
        sma20 = await calculate_sma(data, 20)
        results["SMA20"] = {"signal": sma20.signal, "description": sma20.description}
        signals[sma20.signal] += 1
    except:
        pass
    
    try:
        sma50 = await calculate_sma(data, 50)
        results["SMA50"] = {"signal": sma50.signal, "description": sma50.description}
        signals[sma50.signal] += 1
    except:
        pass
    
    try:
        ema20 = await calculate_ema(data, 20)
        results["EMA20"] = {"signal": ema20.signal, "description": ema20.description}
        signals[ema20.signal] += 1
    except:
        pass
    
    try:
        rsi = await calculate_rsi(data, 14)
        results["RSI14"] = {"signal": rsi.signal, "description": rsi.description}
        signals[rsi.signal] += 1
    except:
        pass
    
    try:
        macd = await calculate_macd(data)
        results["MACD"] = {"signal": macd["signal"], "description": macd["description"]}
        signals[macd["signal"]] += 1
    except:
        pass
    
    try:
        bollinger = await calculate_bollinger(data)
        results["Bollinger"] = {"signal": bollinger["signal"], "description": bollinger["description"]}
        signals[bollinger["signal"]] += 1
    except:
        pass
    
    # Overall signal
    if signals["BUY"] > signals["SELL"] and signals["BUY"] > signals["NEUTRAL"]:
        overall = "BUY"
        confidence = signals["BUY"] / sum(signals.values()) * 100
    elif signals["SELL"] > signals["BUY"] and signals["SELL"] > signals["NEUTRAL"]:
        overall = "SELL"
        confidence = signals["SELL"] / sum(signals.values()) * 100
    else:
        overall = "NEUTRAL"
        confidence = signals["NEUTRAL"] / sum(signals.values()) * 100
    
    return {
        "indicators": results,
        "signal_counts": signals,
        "overall_signal": overall,
        "confidence": f"{confidence:.0f}%",
        "recommendation": {
            "BUY": "📈 Signal d'achat - Les indicateurs suggèrent une tendance haussière",
            "SELL": "📉 Signal de vente - Les indicateurs suggèrent une tendance baissière",
            "NEUTRAL": "⏸️ Signal neutre - Attendre une confirmation de tendance"
        }[overall]
    }


# ============================================================
# Price Alerts
# ============================================================

class PriceAlert(BaseModel):
    symbol: str
    target_price: float
    condition: str  # "above" or "below"
    active: bool = True


# In-memory alerts (in production, store in DB)
_alerts: List[Dict] = []


@router.post("/alerts/create")
async def create_alert(alert: PriceAlert):
    """Create a price alert"""
    alert_dict = alert.dict()
    alert_dict["id"] = len(_alerts)
    _alerts.append(alert_dict)
    return {"success": True, "alert": alert_dict}


@router.get("/alerts")
async def get_alerts():
    """Get all active alerts"""
    return {"alerts": [a for a in _alerts if a.get("active", True)]}


@router.delete("/alerts/{alert_id}")
async def delete_alert(alert_id: int):
    """Delete an alert"""
    if 0 <= alert_id < len(_alerts):
        _alerts[alert_id]["active"] = False
        return {"success": True}
    raise HTTPException(status_code=404, detail="Alert not found")
