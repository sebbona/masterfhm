import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Brains
export const getBrains = () => api.get('/brains');

// Signals
export const getSignals = () => api.get('/signals');
export const getSignal = (pair) => api.get(`/signals/${pair}`);
export const generateSignal = (pair) => api.post(`/signals/generate/${pair}`);

// Market Data
export const getMarketData = () => api.get('/market');
export const getPairMarketData = (pair) => api.get(`/market/${pair}`);
export const getCandles = (pair, timeframe = 'H1', count = 100) => 
  api.get(`/market/${pair}/candles`, { params: { timeframe, count } });

// Trades
export const getTrades = (params = {}) => api.get('/trades', { params });
export const createTrade = (trade) => api.post('/trades', trade);
export const updateTrade = (tradeId, update) => api.patch(`/trades/${tradeId}`, update);
export const closeTrade = (tradeId, profitLoss = 0) => 
  api.delete(`/trades/${tradeId}`, { params: { profit_loss: profitLoss } });

// Performance
export const getPerformance = () => api.get('/performance');
export const getDailyPerformance = (days = 30) => 
  api.get('/performance/daily', { params: { days } });

// Settings
export const getRiskSettings = () => api.get('/settings/risk');
export const updateRiskSettings = (settings) => api.patch('/settings/risk', settings);

// Sentiment
export const getAllSentiment = () => api.get('/sentiment');
export const getPairSentiment = (pair) => api.get(`/sentiment/${pair}`);

// Strategies
export const getStrategies = () => api.get('/strategies');

// MT4 Status
export const getMT4Status = () => api.get('/mt4/status');

// Health
export const getHealth = () => api.get('/health');

export default api;
