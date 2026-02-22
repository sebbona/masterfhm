import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  MessageSquare, TrendingUp, TrendingDown, 
  Minus, RefreshCw, AlertCircle 
} from 'lucide-react';
import { getAllSentiment } from '../../services/api';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';

const TRADING_PAIRS = ["EURUSD", "GBPUSD", "USDCHF", "USDJPY", "XAUUSD", "BTCUSD"];

const getSentimentIcon = (sentiment) => {
  switch (sentiment?.toLowerCase()) {
    case 'bullish': return TrendingUp;
    case 'bearish': return TrendingDown;
    default: return Minus;
  }
};

const getSentimentColor = (sentiment) => {
  switch (sentiment?.toLowerCase()) {
    case 'bullish': return '#00E396';
    case 'bearish': return '#FF4560';
    default: return '#9CA3AF';
  }
};

export const Sentiment = () => {
  const [sentiments, setSentiments] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSentiments = async () => {
    try {
      const response = await getAllSentiment();
      setSentiments(response.data || {});
    } catch (error) {
      console.error('Error fetching sentiments:', error);
      toast.error('Failed to load sentiment data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSentiments();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSentiments();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#9CA3AF]">Analyzing market sentiment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] p-4 md:p-6" data-testid="sentiment">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-6 h-6 text-[#3B82F6]" />
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#F3F4F6]">
              AI Sentiment Analysis
            </h1>
            <p className="text-xs text-[#6B7280]">
              Powered by Claude Sonnet 4.5
            </p>
          </div>
        </div>
        
        <Button 
          onClick={handleRefresh}
          disabled={refreshing}
          variant="outline"
          className="border-white/10"
        >
          <RefreshCw className={cn("w-4 h-4 mr-2", refreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Sentiment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {TRADING_PAIRS.map((pair, idx) => {
          const data = sentiments[pair] || {};
          const Icon = getSentimentIcon(data.sentiment);
          const color = getSentimentColor(data.sentiment);
          
          return (
            <motion.div
              key={pair}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="p-5 bg-[#0A0A0A] border border-white/5 rounded-lg card-hover"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <span className="font-heading font-bold text-xl text-[#F3F4F6]">
                  {pair}
                </span>
                <div 
                  className="p-2 rounded-lg"
                  style={{ backgroundColor: `${color}15` }}
                >
                  <Icon className="w-5 h-5" style={{ color }} />
                </div>
              </div>

              {/* Sentiment Badge */}
              <div 
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-4"
                style={{ 
                  backgroundColor: `${color}15`,
                  border: `1px solid ${color}30`
                }}
              >
                <span 
                  className="font-mono text-sm font-semibold uppercase"
                  style={{ color }}
                >
                  {data.sentiment || 'NEUTRAL'}
                </span>
                <span className="font-mono text-xs text-[#6B7280]">
                  ({data.score?.toFixed(2) || '0.00'})
                </span>
              </div>

              {/* Score Bar */}
              <div className="mb-4">
                <div className="h-2 bg-[#1F2937] rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${Math.abs(data.score || 0) * 50 + 50}%`,
                      backgroundColor: color
                    }}
                  />
                </div>
                <div className="flex justify-between mt-1 text-xs text-[#6B7280]">
                  <span>Bearish</span>
                  <span>Neutral</span>
                  <span>Bullish</span>
                </div>
              </div>

              {/* Summary */}
              <div className="mb-4">
                <p className="text-xs text-[#9CA3AF] mb-1">Summary</p>
                <p className="text-sm text-[#F3F4F6] leading-relaxed">
                  {data.summary || 'No analysis available'}
                </p>
              </div>

              {/* Key Factors */}
              {data.key_factors && data.key_factors.length > 0 && (
                <div>
                  <p className="text-xs text-[#9CA3AF] mb-2">Key Factors</p>
                  <div className="flex flex-wrap gap-2">
                    {data.key_factors.map((factor, i) => (
                      <span 
                        key={i}
                        className="px-2 py-1 bg-[#121212] text-xs text-[#9CA3AF] rounded"
                      >
                        {factor}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Timestamp */}
              <div className="mt-4 pt-3 border-t border-white/5">
                <span className="text-xs text-[#6B7280] font-mono">
                  Updated: {data.timestamp 
                    ? new Date(data.timestamp).toLocaleString()
                    : 'N/A'
                  }
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Info Note */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-6 p-4 bg-[#3B82F6]/10 border border-[#3B82F6]/30 rounded-lg flex items-start gap-3"
      >
        <AlertCircle className="w-5 h-5 text-[#3B82F6] flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold text-[#3B82F6] mb-1">About AI Sentiment</h3>
          <p className="text-sm text-[#9CA3AF]">
            The sentiment analysis is powered by Claude AI and analyzes current market conditions, 
            economic factors, and technical trends. Sentiment scores range from -1 (very bearish) 
            to +1 (very bullish). This is one of the six brains contributing to trading signals.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Sentiment;
