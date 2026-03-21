/**
 * E.V.E Finance Panel - Crypto market data
 */
import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, RefreshCw, Loader2, Globe } from 'lucide-react';
import { getModeColor } from './ModeSwitch';
import * as api from '../services/api';

export const FinancePanel = ({ mode }) => {
  const [cryptos, setCryptos] = useState([]);
  const [globalData, setGlobalData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  
  const modeColor = getModeColor(mode);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const [topCryptos, global] = await Promise.all([
        api.getTopCryptos(8),
        api.getGlobalMarket()
      ]);
      
      setCryptos(topCryptos);
      setGlobalData(global);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Finance data error:', err);
      setError('Erreur de chargement des données');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    
    // Refresh every 60 seconds
    const interval = setInterval(loadData, 60000);
    return () => clearInterval(interval);
  }, [loadData]);

  const formatNumber = (num, decimals = 2) => {
    if (num >= 1e12) return `$${(num / 1e12).toFixed(decimals)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(decimals)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(decimals)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(decimals)}K`;
    return `$${num.toFixed(decimals)}`;
  };

  const formatPrice = (price) => {
    if (price >= 1000) return `$${price.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
    if (price >= 1) return `$${price.toFixed(2)}`;
    return `$${price.toFixed(4)}`;
  };

  return (
    <div 
      className="h-full flex flex-col bg-black/50 backdrop-blur-xl border border-cyan-500/20 rounded-sm overflow-hidden"
      data-testid="finance-panel"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp size={14} style={{ color: modeColor }} />
          <span className="font-rajdhani text-sm font-semibold tracking-wider text-slate-300">
            MARCHÉS CRYPTO
          </span>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            onClick={loadData}
            disabled={isLoading}
            className="p-1.5 rounded-sm border border-slate-600/30 text-slate-400 
              hover:text-cyan-400 hover:border-cyan-500/30 disabled:opacity-50"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            data-testid="refresh-finance-btn"
          >
            <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
          </motion.button>
        </div>
      </div>

      {/* Global Stats */}
      {globalData && (
        <div className="px-4 py-2 border-b border-cyan-500/10 grid grid-cols-2 gap-2">
          <div>
            <span className="font-mono text-[9px] text-slate-500 block">MARKET CAP</span>
            <span className="font-mono text-xs text-slate-300">
              {formatNumber(globalData.total_market_cap_usd)}
            </span>
          </div>
          <div>
            <span className="font-mono text-[9px] text-slate-500 block">24H CHANGE</span>
            <span className={`font-mono text-xs ${globalData.market_cap_change_24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {globalData.market_cap_change_24h >= 0 ? '+' : ''}{globalData.market_cap_change_24h?.toFixed(2)}%
            </span>
          </div>
          <div>
            <span className="font-mono text-[9px] text-slate-500 block">BTC DOM</span>
            <span className="font-mono text-xs text-amber-400">
              {globalData.btc_dominance?.toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="font-mono text-[9px] text-slate-500 block">ETH DOM</span>
            <span className="font-mono text-xs text-purple-400">
              {globalData.eth_dominance?.toFixed(1)}%
            </span>
          </div>
        </div>
      )}

      {/* Crypto List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin scrollbar-thumb-cyan-500/20">
        {isLoading && cryptos.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 size={24} className="animate-spin text-cyan-500" />
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="font-mono text-xs text-red-400">{error}</p>
            <button 
              onClick={loadData}
              className="mt-2 font-mono text-xs text-cyan-500 hover:text-cyan-400"
            >
              Réessayer
            </button>
          </div>
        ) : (
          cryptos.map((crypto, idx) => (
            <motion.div
              key={crypto.symbol}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.03 }}
              className="flex items-center gap-3 px-3 py-2 rounded-sm bg-slate-900/30 
                border border-transparent hover:border-cyan-500/20 hover:bg-slate-800/30
                transition-colors duration-150"
              data-testid={`crypto-${crypto.symbol}`}
            >
              {/* Rank */}
              <span className="font-mono text-[10px] text-slate-500 w-4">
                #{crypto.rank}
              </span>

              {/* Symbol & Name */}
              <div className="flex-1 min-w-0">
                <span className="font-rajdhani text-xs font-semibold text-slate-300">
                  {crypto.symbol}
                </span>
                <span className="font-mono text-[10px] text-slate-500 ml-2">
                  {crypto.name}
                </span>
              </div>

              {/* Price */}
              <span className="font-mono text-xs text-slate-200">
                {formatPrice(crypto.price_usd)}
              </span>

              {/* Change */}
              <div className={`flex items-center gap-1 min-w-[60px] justify-end ${
                crypto.change_24h >= 0 ? 'text-green-400' : 'text-red-400'
              }`}>
                {crypto.change_24h >= 0 ? (
                  <TrendingUp size={10} />
                ) : (
                  <TrendingDown size={10} />
                )}
                <span className="font-mono text-[10px]">
                  {crypto.change_24h >= 0 ? '+' : ''}{crypto.change_24h?.toFixed(2)}%
                </span>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-cyan-500/20 flex justify-between items-center">
        <span className="font-mono text-[9px] text-slate-500">
          Provider: {cryptos[0]?.provider || 'CoinGecko'}
        </span>
        {lastUpdate && (
          <span className="font-mono text-[9px] text-slate-600">
            MAJ: {lastUpdate.toLocaleTimeString('fr-FR')}
          </span>
        )}
      </div>
    </div>
  );
};

export default FinancePanel;
