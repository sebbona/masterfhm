# MT4 Six Brain AI Trading System - PRD

## Original Problem Statement
Créer un Expert Advisor MT4 connecté à Python avec 6 cerveaux intelligents. Implémenter les 10 meilleures stratégies de trading algorithmique rentables pour scalping, swing et day trading. Paires: EURUSD, GBPUSD, USDCHF, USDJPY, XAUUSD, BTCUSD.

## User Choices
- 6 cerveaux: stratégies indépendantes + modèles ML + multi-timeframes avec vote majoritaire
- Connexion Socket TCP/IP temps réel
- Dashboard complet: signaux temps réel, gestion paramètres, historique trades, performances
- Risque configurable par utilisateur
- Claude Sonnet 4.5 pour analyse de sentiment

## Architecture

### Backend (FastAPI + Python)
- **6 Brains System**:
  1. Strategy Ensemble - Combine 10 trading strategies with weighted voting
  2. ML Predictor - Machine learning predictions
  3. Multi-Timeframe - Analyzes M5, M15, H1, H4, D1
  4. AI Sentiment - Claude Sonnet 4.5 sentiment analysis
  5. Pattern Recognition - Chart pattern detection
  6. Risk Manager - Risk assessment and position sizing

- **10 Trading Strategies**:
  1. RSI Divergence (Scalp)
  2. MACD Crossover (Day)
  3. Bollinger Bands Squeeze (Scalp)
  4. EMA 9/21 Crossover (Day)
  5. Fibonacci Retracement (Swing)
  6. Ichimoku Cloud (Swing)
  7. S/R Breakout (Day)
  8. Volume Profile VWAP (Scalp)
  9. Price Action Patterns (Day)
  10. Mean Reversion Z-Score (Scalp)

- **Socket Server**: TCP/IP connection for MT4 EA communication (port 9999)
- **WebSocket**: Real-time updates to frontend
- **MongoDB**: Signals, trades, settings storage

### Frontend (React + Tailwind)
- Dashboard with live signals and brain status
- Trade History with filters
- Analytics with performance charts
- Sentiment Analysis page
- Settings for risk management

### MT4 Expert Advisor
- MQL4 file (SixBrainEA.mq4)
- Socket connection to Python backend
- Automatic order execution

## What's Been Implemented
- [x] 6 Brain System with consensus voting
- [x] 10 Trading Strategies
- [x] Socket Server for MT4
- [x] WebSocket real-time updates
- [x] Claude Sonnet 4.5 sentiment analysis
- [x] Complete dashboard UI
- [x] Trade history page
- [x] Analytics with charts
- [x] Settings with risk sliders
- [x] MT4 EA download

## Date: 2026-02-22

## Prioritized Backlog

### P0 (Critical)
- All core features implemented ✓

### P1 (High)
- Backtesting module for strategy validation
- Advanced order types (trailing stop, partial close)
- Multi-account support

### P2 (Medium)
- Email/Telegram notifications
- Strategy optimization wizard
- Historical performance export

## Next Tasks
1. Add backtesting functionality
2. Implement trailing stop orders
3. Add notification system (Telegram/Email)
4. Create strategy performance comparison charts
