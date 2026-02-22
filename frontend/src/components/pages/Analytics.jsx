import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart3, TrendingUp, TrendingDown, 
  DollarSign, Target, Activity, PieChart
} from 'lucide-react';
import { getPerformance, getDailyPerformance } from '../../services/api';
import { PerformanceChart, WinRateChart, ProfitDisplay } from '../trading';
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from '../ui/select';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';

const TRADING_PAIRS = ["EURUSD", "GBPUSD", "USDCHF", "USDJPY", "XAUUSD", "BTCUSD"];

const MetricCard = ({ title, value, icon: Icon, subtitle, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-[#3B82F6]/10 text-[#3B82F6]',
    green: 'bg-[#00E396]/10 text-[#00E396]',
    red: 'bg-[#FF4560]/10 text-[#FF4560]',
    amber: 'bg-[#FEB019]/10 text-[#FEB019]'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-5 bg-[#0A0A0A] border border-white/5 rounded-lg"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-[#9CA3AF] uppercase tracking-wider mb-2">{title}</p>
          <p className="font-mono text-3xl font-bold text-[#F3F4F6]">{value}</p>
          {subtitle && (
            <p className="text-xs text-[#6B7280] mt-1">{subtitle}</p>
          )}
        </div>
        <div className={cn("p-3 rounded-xl", colorClasses[color])}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </motion.div>
  );
};

export const Analytics = () => {
  const [performance, setPerformance] = useState(null);
  const [dailyData, setDailyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState('30');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [perfRes, dailyRes] = await Promise.all([
          getPerformance(),
          getDailyPerformance(parseInt(days))
        ]);
        
        setPerformance(perfRes.data);
        setDailyData(dailyRes.data || []);
      } catch (error) {
        console.error('Error fetching analytics:', error);
        toast.error('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [days]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#9CA3AF]">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] p-4 md:p-6" data-testid="analytics">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-6 h-6 text-[#3B82F6]" />
          <h1 className="font-heading text-2xl font-bold text-[#F3F4F6]">
            Analytics
          </h1>
        </div>
        
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="w-[140px] bg-[#0A0A0A] border-white/10">
            <SelectValue placeholder="Time Period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <MetricCard
          title="Total Profit"
          value={<ProfitDisplay value={performance?.total_profit || 0} />}
          icon={DollarSign}
          color={performance?.total_profit >= 0 ? 'green' : 'red'}
          subtitle={`${performance?.closed_trades || 0} closed trades`}
        />
        <MetricCard
          title="Win Rate"
          value={`${performance?.win_rate?.toFixed(1) || 0}%`}
          icon={Target}
          color="blue"
          subtitle={`${performance?.winning_trades || 0}W / ${performance?.losing_trades || 0}L`}
        />
        <MetricCard
          title="Total Trades"
          value={performance?.total_trades || 0}
          icon={Activity}
          color="amber"
          subtitle={`${performance?.open_trades || 0} currently open`}
        />
        <MetricCard
          title="Avg Trade"
          value={
            performance?.closed_trades 
              ? `$${(performance.total_profit / performance.closed_trades).toFixed(2)}`
              : '$0.00'
          }
          icon={PieChart}
          color="blue"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="p-5 bg-[#0A0A0A] border border-white/5 rounded-lg">
          <h3 className="font-heading font-semibold text-[#F3F4F6] mb-4">
            Daily Profit/Loss
          </h3>
          <PerformanceChart data={dailyData} />
        </div>
        
        <div className="p-5 bg-[#0A0A0A] border border-white/5 rounded-lg">
          <h3 className="font-heading font-semibold text-[#F3F4F6] mb-4">
            Win Rate Trend
          </h3>
          <WinRateChart data={dailyData} />
        </div>
      </div>

      {/* Performance by Pair */}
      <div className="p-5 bg-[#0A0A0A] border border-white/5 rounded-lg">
        <h3 className="font-heading font-semibold text-[#F3F4F6] mb-4">
          Performance by Pair
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {TRADING_PAIRS.map(pair => {
            const pairData = performance?.by_pair?.[pair] || {};
            const isProfit = pairData.profit >= 0;
            
            return (
              <motion.div
                key={pair}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 bg-[#121212] border border-white/5 rounded-lg"
              >
                <h4 className="font-heading font-semibold text-sm text-[#F3F4F6] mb-3">
                  {pair}
                </h4>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#9CA3AF]">Trades</span>
                    <span className="font-mono text-sm text-[#F3F4F6]">
                      {pairData.total || 0}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#9CA3AF]">Win Rate</span>
                    <span className="font-mono text-sm text-[#F3F4F6]">
                      {pairData.win_rate?.toFixed(0) || 0}%
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#9CA3AF]">P&L</span>
                    <ProfitDisplay value={pairData.profit || 0} />
                  </div>
                  
                  {/* Win/Loss bar */}
                  <div className="h-1.5 bg-[#1F2937] rounded-full overflow-hidden flex mt-2">
                    <div 
                      className="h-full bg-[#00E396]"
                      style={{ 
                        width: `${pairData.total ? (pairData.winning / pairData.total) * 100 : 0}%` 
                      }}
                    />
                    <div 
                      className="h-full bg-[#FF4560]"
                      style={{ 
                        width: `${pairData.total ? (pairData.losing / pairData.total) * 100 : 0}%` 
                      }}
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
