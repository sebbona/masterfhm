/**
 * TradingPanel - Technical Analysis Tools
 * RSI, MACD, Bollinger Bands, Price Alerts
 */
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, TrendingDown, Activity, BarChart3, 
  ArrowUpCircle, ArrowDownCircle, MinusCircle, Plus, Trash2, Bell
} from 'lucide-react';
import { getModeColor } from './ModeSwitch';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

export const TradingPanel = ({ mode = 'General' }) => {
  const modeColor = getModeColor(mode);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [pricesInput, setPricesInput] = useState('');
  const [activeIndicator, setActiveIndicator] = useState('analyze');
  
  // Alerts
  const [alerts, setAlerts] = useState([]);
  const [alertSymbol, setAlertSymbol] = useState('');
  const [alertPrice, setAlertPrice] = useState('');
  const [alertCondition, setAlertCondition] = useState('above');

  const parsePrices = (input) => {
    return input.split(',').map(p => parseFloat(p.trim())).filter(p => !isNaN(p));
  };

  const runAnalysis = async (endpoint) => {
    const prices = parsePrices(pricesInput);
    if (prices.length < 20) {
      setResult({ type: 'error', message: 'Minimum 20 prix requis' });
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/trading/indicators/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prices })
      });
      const data = await response.json();
      setResult({ type: endpoint, data });
    } catch (err) {
      setResult({ type: 'error', message: err.message });
    }
    setLoading(false);
  };

  const runFullAnalysis = async () => {
    const prices = parsePrices(pricesInput);
    if (prices.length < 30) {
      setResult({ type: 'error', message: 'Minimum 30 prix pour analyse complète' });
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/trading/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prices })
      });
      const data = await response.json();
      setResult({ type: 'full', data });
    } catch (err) {
      setResult({ type: 'error', message: err.message });
    }
    setLoading(false);
  };

  const createAlert = async () => {
    if (!alertSymbol || !alertPrice) return;
    
    try {
      const response = await fetch(`${API_URL}/api/trading/alerts/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: alertSymbol.toUpperCase(),
          target_price: parseFloat(alertPrice),
          condition: alertCondition
        })
      });
      const data = await response.json();
      if (data.success) {
        setAlerts(prev => [...prev, data.alert]);
        setAlertSymbol('');
        setAlertPrice('');
      }
    } catch (err) {
      console.error('Alert creation failed:', err);
    }
  };

  const deleteAlert = async (alertId) => {
    try {
      await fetch(`${API_URL}/api/trading/alerts/${alertId}`, { method: 'DELETE' });
      setAlerts(prev => prev.filter(a => a.id !== alertId));
    } catch (err) {
      console.error('Alert deletion failed:', err);
    }
  };

  const SignalBadge = ({ signal }) => {
    const config = {
      BUY: { color: 'bg-green-500/20 text-green-400', icon: ArrowUpCircle },
      SELL: { color: 'bg-red-500/20 text-red-400', icon: ArrowDownCircle },
      NEUTRAL: { color: 'bg-slate-500/20 text-slate-400', icon: MinusCircle }
    };
    const { color, icon: Icon } = config[signal] || config.NEUTRAL;
    
    return (
      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-semibold ${color}`}>
        <Icon size={10} />
        {signal}
      </span>
    );
  };

  const indicators = [
    { id: 'analyze', label: 'Full', icon: BarChart3 },
    { id: 'rsi', label: 'RSI', icon: Activity },
    { id: 'macd', label: 'MACD', icon: TrendingUp },
    { id: 'bollinger', label: 'BB', icon: TrendingDown }
  ];

  return (
    <div className="h-full flex flex-col p-3 overflow-hidden" data-testid="trading-panel">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 size={16} style={{ color: modeColor }} />
        <span className="font-rajdhani font-semibold text-sm tracking-wider" style={{ color: modeColor }}>
          ANALYSE TECHNIQUE
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3">
        {/* Price Input */}
        <div className="bg-slate-800/30 rounded p-2 space-y-2">
          <div className="text-[10px] text-slate-400 font-semibold">DONNÉES DE PRIX</div>
          <textarea
            value={pricesInput}
            onChange={e => setPricesInput(e.target.value)}
            placeholder="100.5, 102.3, 101.8, 103.2, ... (min 20 valeurs)"
            rows={3}
            className="w-full bg-slate-900/50 border border-slate-700 rounded px-2 py-1.5
              text-[11px] text-white placeholder-slate-600 focus:border-cyan-500/50 focus:outline-none resize-none font-mono"
          />
          <div className="text-[9px] text-slate-500">
            {parsePrices(pricesInput).length} prix détectés
          </div>
        </div>

        {/* Indicator Tabs */}
        <div className="flex gap-1">
          {indicators.map(ind => (
            <button
              key={ind.id}
              onClick={() => setActiveIndicator(ind.id)}
              className={`flex-1 py-1.5 px-2 rounded text-[9px] font-semibold tracking-wider
                flex items-center justify-center gap-1 transition-colors
                ${activeIndicator === ind.id 
                  ? 'bg-amber-500/20 text-amber-400' 
                  : 'bg-slate-800/50 text-slate-500 hover:text-slate-300'
                }`}
            >
              <ind.icon size={10} />
              {ind.label}
            </button>
          ))}
        </div>

        {/* Run Button */}
        <motion.button
          onClick={() => activeIndicator === 'analyze' ? runFullAnalysis() : runAnalysis(activeIndicator)}
          disabled={loading || parsePrices(pricesInput).length < 20}
          className="w-full py-2 rounded text-[11px] font-semibold tracking-wider
            bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 transition-colors
            disabled:opacity-50 flex items-center justify-center gap-2"
          whileTap={{ scale: 0.98 }}
          data-testid="run-analysis-btn"
        >
          <Activity size={12} className={loading ? 'animate-pulse' : ''} />
          {activeIndicator === 'analyze' ? 'ANALYSE COMPLÈTE' : `CALCULER ${activeIndicator.toUpperCase()}`}
        </motion.button>

        {/* Results */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-slate-900/50 rounded p-2 space-y-2"
            data-testid="trading-result"
          >
            {result.type === 'full' && result.data && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">SIGNAL GLOBAL</span>
                  <SignalBadge signal={result.data.overall_signal} />
                </div>
                <div className="text-[9px] text-slate-500">
                  Confiance: <span className="text-amber-400">{result.data.confidence}</span>
                </div>
                <div className="text-[10px] text-white/80 bg-slate-800/50 rounded p-2">
                  {result.data.recommendation}
                </div>
                
                {/* Individual indicators */}
                <div className="space-y-1 mt-2">
                  <div className="text-[9px] text-slate-500 font-semibold">INDICATEURS:</div>
                  {Object.entries(result.data.indicators || {}).map(([name, ind]) => (
                    <div key={name} className="flex items-center justify-between text-[9px]">
                      <span className="text-slate-400">{name}</span>
                      <SignalBadge signal={ind.signal} />
                    </div>
                  ))}
                </div>
              </>
            )}

            {(result.type === 'rsi' || result.type === 'sma' || result.type === 'ema') && result.data && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">{result.data.name || result.type.toUpperCase()}</span>
                  <SignalBadge signal={result.data.signal} />
                </div>
                <div className="text-[10px] text-white/80">{result.data.description}</div>
                {result.data.values && (
                  <div className="text-[9px] text-slate-500">
                    Dernière valeur: <span className="text-cyan-400">
                      {result.data.values[result.data.values.length - 1]?.toFixed(2)}
                    </span>
                  </div>
                )}
              </>
            )}

            {result.type === 'macd' && result.data && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">MACD</span>
                  <SignalBadge signal={result.data.signal} />
                </div>
                <div className="text-[10px] text-white/80">{result.data.description}</div>
                <div className="grid grid-cols-3 gap-2 text-[9px]">
                  <div className="text-center">
                    <div className="text-slate-500">MACD</div>
                    <div className="text-cyan-400">{result.data.current?.macd?.toFixed(2)}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-slate-500">Signal</div>
                    <div className="text-purple-400">{result.data.current?.signal?.toFixed(2)}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-slate-500">Histo</div>
                    <div className={result.data.current?.histogram > 0 ? 'text-green-400' : 'text-red-400'}>
                      {result.data.current?.histogram?.toFixed(2)}
                    </div>
                  </div>
                </div>
              </>
            )}

            {result.type === 'bollinger' && result.data && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">BOLLINGER BANDS</span>
                  <SignalBadge signal={result.data.signal} />
                </div>
                <div className="text-[10px] text-white/80">{result.data.description}</div>
                <div className="grid grid-cols-2 gap-2 text-[9px]">
                  <div>
                    <div className="text-slate-500">Bande haute</div>
                    <div className="text-red-400">{result.data.current?.upper?.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Bande basse</div>
                    <div className="text-green-400">{result.data.current?.lower?.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">%B</div>
                    <div className="text-cyan-400">{(result.data.current?.percent_b * 100)?.toFixed(1)}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Bandwidth</div>
                    <div className="text-amber-400">{result.data.current?.bandwidth?.toFixed(1)}%</div>
                  </div>
                </div>
              </>
            )}

            {result.type === 'error' && (
              <div className="text-[10px] text-red-400">
                Erreur: {result.message}
              </div>
            )}
          </motion.div>
        )}

        {/* Price Alerts */}
        <div className="bg-slate-800/30 rounded p-2 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold">
              <Bell size={10} />
              ALERTES PRIX
            </div>
          </div>
          
          <div className="flex gap-1">
            <input
              type="text"
              value={alertSymbol}
              onChange={e => setAlertSymbol(e.target.value)}
              placeholder="BTC"
              className="w-16 bg-slate-900/50 border border-slate-700 rounded px-2 py-1
                text-[10px] text-white placeholder-slate-600 focus:border-cyan-500/50 focus:outline-none"
            />
            <select
              value={alertCondition}
              onChange={e => setAlertCondition(e.target.value)}
              className="bg-slate-900/50 border border-slate-700 rounded px-1 py-1
                text-[10px] text-white focus:border-cyan-500/50 focus:outline-none"
            >
              <option value="above">{'>'}</option>
              <option value="below">{'<'}</option>
            </select>
            <input
              type="number"
              value={alertPrice}
              onChange={e => setAlertPrice(e.target.value)}
              placeholder="Prix"
              className="flex-1 bg-slate-900/50 border border-slate-700 rounded px-2 py-1
                text-[10px] text-white placeholder-slate-600 focus:border-cyan-500/50 focus:outline-none"
            />
            <motion.button
              onClick={createAlert}
              disabled={!alertSymbol || !alertPrice}
              className="px-2 bg-green-500/20 text-green-400 rounded disabled:opacity-50"
              whileTap={{ scale: 0.95 }}
            >
              <Plus size={12} />
            </motion.button>
          </div>
          
          {alerts.length > 0 && (
            <div className="space-y-1 mt-2">
              {alerts.map(alert => (
                <div key={alert.id} className="flex items-center justify-between bg-slate-800/50 rounded px-2 py-1">
                  <span className="text-[9px] text-white">
                    {alert.symbol} {alert.condition === 'above' ? '>' : '<'} ${alert.target_price}
                  </span>
                  <button
                    onClick={() => deleteAlert(alert.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TradingPanel;
