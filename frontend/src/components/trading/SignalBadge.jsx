import { TrendingUp, TrendingDown, Minus, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export const SignalBadge = ({ signal, size = 'default' }) => {
  const baseClasses = "font-mono uppercase tracking-wider rounded-full flex items-center gap-1.5";
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    default: "text-sm px-3 py-1",
    lg: "text-base px-4 py-1.5"
  };
  
  const signalConfig = {
    BUY: {
      classes: "bg-[#00E396]/10 text-[#00E396] border border-[#00E396]/30",
      icon: TrendingUp
    },
    SELL: {
      classes: "bg-[#FF4560]/10 text-[#FF4560] border border-[#FF4560]/30",
      icon: TrendingDown
    },
    HOLD: {
      classes: "bg-[#9CA3AF]/10 text-[#9CA3AF] border border-[#9CA3AF]/30",
      icon: Minus
    }
  };

  const config = signalConfig[signal] || signalConfig.HOLD;
  const Icon = config.icon;

  return (
    <span className={cn(baseClasses, sizeClasses[size], config.classes)}>
      <Icon className="w-3.5 h-3.5" />
      {signal}
    </span>
  );
};

export const PriceDisplay = ({ price, previousPrice, pair }) => {
  const isUp = price > previousPrice;
  const isDown = price < previousPrice;
  
  // Determine decimal places based on pair
  const decimals = pair?.includes('JPY') ? 3 : pair === 'BTCUSD' ? 2 : pair === 'XAUUSD' ? 2 : 5;
  
  return (
    <div className="flex items-center gap-2">
      <span className={cn(
        "font-mono text-lg font-semibold transition-colors duration-300",
        isUp && "text-[#00E396]",
        isDown && "text-[#FF4560]",
        !isUp && !isDown && "text-[#F3F4F6]"
      )}>
        {price?.toFixed(decimals)}
      </span>
      {isUp && <ArrowUp className="w-4 h-4 text-[#00E396]" />}
      {isDown && <ArrowDown className="w-4 h-4 text-[#FF4560]" />}
    </div>
  );
};

export const ConfidenceMeter = ({ confidence }) => {
  const getColor = () => {
    if (confidence >= 80) return '#00E396';
    if (confidence >= 60) return '#FEB019';
    return '#FF4560';
  };

  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-2 bg-[#1F2937] rounded-full overflow-hidden">
        <div 
          className="h-full rounded-full transition-all duration-500"
          style={{ 
            width: `${confidence}%`,
            backgroundColor: getColor()
          }}
        />
      </div>
      <span className="font-mono text-sm" style={{ color: getColor() }}>
        {confidence?.toFixed(1)}%
      </span>
    </div>
  );
};

export const ProfitDisplay = ({ value, showSign = true }) => {
  const isPositive = value > 0;
  const isNegative = value < 0;
  
  return (
    <span className={cn(
      "font-mono font-semibold",
      isPositive && "text-[#00E396]",
      isNegative && "text-[#FF4560]",
      !isPositive && !isNegative && "text-[#9CA3AF]"
    )}>
      {showSign && isPositive && '+'}
      ${value?.toFixed(2)}
    </span>
  );
};

export default SignalBadge;
