import { motion } from 'framer-motion';
import { Brain, Zap, Activity, TrendingUp, Shield, Eye } from 'lucide-react';
import { cn } from '../../lib/utils';

const brainIcons = {
  1: Brain,      // Strategy Ensemble
  2: Zap,        // ML Predictor
  3: Activity,   // Multi-Timeframe
  4: Eye,        // AI Sentiment
  5: TrendingUp, // Pattern Recognition
  6: Shield      // Risk Manager
};

const brainColors = {
  1: '#3B82F6', // Blue
  2: '#8B5CF6', // Purple
  3: '#06B6D4', // Cyan
  4: '#F59E0B', // Amber
  5: '#10B981', // Emerald
  6: '#EF4444', // Red
};

export const BrainCard = ({ brain, isHighlighted = false }) => {
  const Icon = brainIcons[brain.id] || Brain;
  const color = brainColors[brain.id] || '#3B82F6';
  
  const getSignalColor = () => {
    switch(brain.last_signal) {
      case 'BUY': return '#00E396';
      case 'SELL': return '#FF4560';
      default: return '#9CA3AF';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02 }}
      className={cn(
        "relative p-4 rounded-lg border transition-all duration-300",
        "bg-[#0A0A0A] border-white/5",
        isHighlighted && "border-[var(--brain-color)]/50 shadow-[0_0_20px_var(--brain-glow)]"
      )}
      style={{
        '--brain-color': color,
        '--brain-glow': `${color}20`
      }}
    >
      {/* Status indicator */}
      <div className="absolute top-3 right-3">
        <div className={cn(
          "w-2 h-2 rounded-full",
          brain.status === 'ACTIVE' ? "bg-[#00E396] animate-pulse" : "bg-[#FF4560]"
        )} />
      </div>

      {/* Icon and title */}
      <div className="flex items-center gap-3 mb-3">
        <div 
          className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}20` }}
        >
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <div>
          <h3 className="font-heading font-semibold text-sm text-[#F3F4F6]">
            {brain.name}
          </h3>
          <p className="text-xs text-[#9CA3AF]">{brain.type}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-xs text-[#9CA3AF]">Accuracy</span>
          <span className="font-mono text-sm" style={{ color }}>
            {brain.accuracy?.toFixed(1)}%
          </span>
        </div>
        
        <div className="w-full h-1.5 bg-[#1F2937] rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${brain.accuracy}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="h-full rounded-full"
            style={{ backgroundColor: color }}
          />
        </div>

        <div className="flex justify-between items-center pt-1">
          <span className="text-xs text-[#9CA3AF]">Last Signal</span>
          <span 
            className="font-mono text-xs font-semibold px-2 py-0.5 rounded"
            style={{ 
              color: getSignalColor(),
              backgroundColor: `${getSignalColor()}15`
            }}
          >
            {brain.last_signal || 'NONE'}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-xs text-[#9CA3AF]">Signals Today</span>
          <span className="font-mono text-sm text-[#F3F4F6]">
            {brain.signals_today}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

export const BrainVotingPanel = ({ votes = [] }) => {
  const buyVotes = votes.filter(v => v.signal === 'BUY');
  const sellVotes = votes.filter(v => v.signal === 'SELL');
  const holdVotes = votes.filter(v => v.signal === 'HOLD');

  const totalConfidence = votes.reduce((sum, v) => sum + v.confidence, 0);
  const buyWeight = buyVotes.reduce((sum, v) => sum + v.confidence, 0) / totalConfidence * 100 || 0;
  const sellWeight = sellVotes.reduce((sum, v) => sum + v.confidence, 0) / totalConfidence * 100 || 0;

  return (
    <div className="p-4 bg-[#0A0A0A] border border-white/5 rounded-lg">
      <h3 className="font-heading font-semibold text-sm text-[#F3F4F6] mb-4">
        Brain Consensus
      </h3>

      {/* Vote bar */}
      <div className="h-3 bg-[#1F2937] rounded-full overflow-hidden flex mb-4">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${buyWeight}%` }}
          className="h-full bg-[#00E396]"
        />
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${sellWeight}%` }}
          className="h-full bg-[#FF4560]"
        />
      </div>

      {/* Vote counts */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="p-2 bg-[#00E396]/10 rounded">
          <div className="font-mono text-lg font-bold text-[#00E396]">{buyVotes.length}</div>
          <div className="text-xs text-[#9CA3AF]">BUY</div>
        </div>
        <div className="p-2 bg-[#9CA3AF]/10 rounded">
          <div className="font-mono text-lg font-bold text-[#9CA3AF]">{holdVotes.length}</div>
          <div className="text-xs text-[#9CA3AF]">HOLD</div>
        </div>
        <div className="p-2 bg-[#FF4560]/10 rounded">
          <div className="font-mono text-lg font-bold text-[#FF4560]">{sellVotes.length}</div>
          <div className="text-xs text-[#9CA3AF]">SELL</div>
        </div>
      </div>

      {/* Individual votes */}
      <div className="mt-4 space-y-2">
        {votes.map((vote, idx) => (
          <div 
            key={idx}
            className="flex items-center justify-between p-2 bg-[#121212] rounded text-xs"
          >
            <span className="text-[#9CA3AF]">{vote.brain_name}</span>
            <div className="flex items-center gap-2">
              <span className={cn(
                "font-mono font-semibold",
                vote.signal === 'BUY' && "text-[#00E396]",
                vote.signal === 'SELL' && "text-[#FF4560]",
                vote.signal === 'HOLD' && "text-[#9CA3AF]"
              )}>
                {vote.signal}
              </span>
              <span className="text-[#6B7280]">{vote.confidence?.toFixed(0)}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BrainCard;
