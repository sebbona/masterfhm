import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight, Clock } from 'lucide-react';
import { SignalBadge, ConfidenceMeter, PriceDisplay } from './SignalBadge';
import { cn } from '../../lib/utils';

export const SignalCard = ({ signal, marketData, onSelect }) => {
  if (!signal) return null;

  const currentPrice = marketData?.[signal.pair]?.bid || signal.price;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      onClick={() => onSelect?.(signal)}
      className={cn(
        "p-4 rounded-lg border cursor-pointer transition-all duration-300 card-hover",
        "bg-[#0A0A0A] border-white/5",
        signal.signal === 'BUY' && "gradient-buy",
        signal.signal === 'SELL' && "gradient-sell"
      )}
      data-testid={`signal-card-${signal.pair}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="font-heading font-bold text-xl text-[#F3F4F6]">
            {signal.pair}
          </span>
          <SignalBadge signal={signal.signal} />
        </div>
        <div className="flex items-center gap-1 text-xs text-[#6B7280]">
          <Clock className="w-3 h-3" />
          <span className="font-mono">
            {new Date(signal.timestamp).toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* Price and confidence */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1">Current Price</p>
          <PriceDisplay 
            price={currentPrice} 
            previousPrice={signal.price}
            pair={signal.pair}
          />
        </div>
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1">Confidence</p>
          <ConfidenceMeter confidence={signal.confidence} />
        </div>
      </div>

      {/* TP/SL */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/5">
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1">Entry</p>
          <p className="font-mono text-sm text-[#F3F4F6]">
            {signal.price?.toFixed(signal.pair?.includes('JPY') ? 3 : 5)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1 flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3 text-[#00E396]" />
            Take Profit
          </p>
          <p className="font-mono text-sm text-[#00E396]">
            {signal.take_profit?.toFixed(signal.pair?.includes('JPY') ? 3 : 5)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9CA3AF] mb-1 flex items-center gap-1">
            <ArrowDownRight className="w-3 h-3 text-[#FF4560]" />
            Stop Loss
          </p>
          <p className="font-mono text-sm text-[#FF4560]">
            {signal.stop_loss?.toFixed(signal.pair?.includes('JPY') ? 3 : 5)}
          </p>
        </div>
      </div>

      {/* Strategy info */}
      <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
        <span className="text-xs text-[#6B7280]">{signal.strategy_name}</span>
        <span className="text-xs font-mono text-[#6B7280]">
          {signal.trading_style} · {signal.timeframe}
        </span>
      </div>
    </motion.div>
  );
};

export const SignalList = ({ signals, marketData, onSelect }) => {
  const signalArray = Object.values(signals || {});

  if (signalArray.length === 0) {
    return (
      <div className="p-8 text-center text-[#6B7280]">
        <p>No signals available</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {signalArray.map((signal, idx) => (
        <SignalCard 
          key={signal.pair || idx}
          signal={signal}
          marketData={marketData}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
};

export default SignalCard;
