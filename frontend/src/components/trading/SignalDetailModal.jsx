import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, ArrowUpRight, ArrowDownRight, Clock, 
  TrendingUp, AlertTriangle, CheckCircle 
} from 'lucide-react';
import { Button } from '../ui/button';
import { SignalBadge, ConfidenceMeter } from './SignalBadge';
import { BrainVotingPanel } from './BrainCard';
import { cn } from '../../lib/utils';

export const SignalDetailModal = ({ signal, isOpen, onClose, onExecute }) => {
  const [isExecuting, setIsExecuting] = useState(false);

  if (!signal) return null;

  const handleExecute = async () => {
    setIsExecuting(true);
    try {
      await onExecute?.(signal);
    } finally {
      setIsExecuting(false);
    }
  };

  const decimals = signal.pair?.includes('JPY') ? 3 : signal.pair === 'BTCUSD' ? 2 : 5;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
          />
          
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-2xl z-50"
            data-testid="signal-detail-modal"
          >
            <div className="bg-[#0A0A0A] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
              {/* Header */}
              <div className={cn(
                "px-6 py-4 border-b border-white/10 flex items-center justify-between",
                signal.signal === 'BUY' && "gradient-buy",
                signal.signal === 'SELL' && "gradient-sell"
              )}>
                <div className="flex items-center gap-4">
                  <span className="font-heading font-bold text-2xl text-[#F3F4F6]">
                    {signal.pair}
                  </span>
                  <SignalBadge signal={signal.signal} size="lg" />
                </div>
                <button 
                  onClick={onClose}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-[#9CA3AF]" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 space-y-6">
                {/* Price Grid */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-[#121212] rounded-lg">
                    <p className="text-xs text-[#9CA3AF] mb-2">Entry Price</p>
                    <p className="font-mono text-xl font-bold text-[#F3F4F6]">
                      {signal.price?.toFixed(decimals)}
                    </p>
                  </div>
                  <div className="p-4 bg-[#121212] rounded-lg">
                    <p className="text-xs text-[#9CA3AF] mb-2 flex items-center gap-1">
                      <ArrowUpRight className="w-3 h-3 text-[#00E396]" />
                      Take Profit
                    </p>
                    <p className="font-mono text-xl font-bold text-[#00E396]">
                      {signal.take_profit?.toFixed(decimals)}
                    </p>
                  </div>
                  <div className="p-4 bg-[#121212] rounded-lg">
                    <p className="text-xs text-[#9CA3AF] mb-2 flex items-center gap-1">
                      <ArrowDownRight className="w-3 h-3 text-[#FF4560]" />
                      Stop Loss
                    </p>
                    <p className="font-mono text-xl font-bold text-[#FF4560]">
                      {signal.stop_loss?.toFixed(decimals)}
                    </p>
                  </div>
                </div>

                {/* Confidence & Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-[#121212] rounded-lg">
                    <p className="text-xs text-[#9CA3AF] mb-2">Signal Confidence</p>
                    <ConfidenceMeter confidence={signal.confidence} />
                  </div>
                  <div className="p-4 bg-[#121212] rounded-lg">
                    <p className="text-xs text-[#9CA3AF] mb-2">Lot Size</p>
                    <p className="font-mono text-xl font-bold text-[#F3F4F6]">
                      {signal.lot_size?.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Strategy Info */}
                <div className="flex items-center gap-4 p-4 bg-[#121212] rounded-lg">
                  <div className="flex-1">
                    <p className="text-xs text-[#9CA3AF]">Strategy</p>
                    <p className="text-sm text-[#F3F4F6]">{signal.strategy_name}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-[#9CA3AF]">Style</p>
                    <p className="text-sm text-[#F3F4F6]">{signal.trading_style}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-[#9CA3AF]">Timeframe</p>
                    <p className="text-sm text-[#F3F4F6]">{signal.timeframe}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-[#9CA3AF] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Time
                    </p>
                    <p className="text-sm font-mono text-[#F3F4F6]">
                      {new Date(signal.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>

                {/* Brain Votes */}
                {signal.brain_votes && signal.brain_votes.length > 0 && (
                  <BrainVotingPanel votes={signal.brain_votes} />
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between bg-[#080808]">
                <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                  <AlertTriangle className="w-4 h-4 text-[#FEB019]" />
                  <span>Trading involves risk. Use proper risk management.</span>
                </div>
                <div className="flex items-center gap-3">
                  <Button 
                    variant="outline" 
                    onClick={onClose}
                    className="border-white/10 hover:bg-white/5"
                  >
                    Close
                  </Button>
                  {signal.signal !== 'HOLD' && (
                    <Button
                      onClick={handleExecute}
                      disabled={isExecuting}
                      className={cn(
                        "min-w-[120px]",
                        signal.signal === 'BUY' 
                          ? "bg-[#00E396] hover:bg-[#00E396]/90 text-black"
                          : "bg-[#FF4560] hover:bg-[#FF4560]/90 text-white"
                      )}
                      data-testid="execute-trade-btn"
                    >
                      {isExecuting ? (
                        <span className="flex items-center gap-2">
                          <span className="animate-spin">⟳</span>
                          Executing...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" />
                          Execute {signal.signal}
                        </span>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SignalDetailModal;
