import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Activity, Brain, TrendingUp, AlertCircle, 
  Wifi, WifiOff, DollarSign, Target, 
  BarChart2, Clock
} from 'lucide-react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { 
  getBrains, getSignals, getPerformance, 
  getMT4Status, createTrade 
} from '../../services/api';
import { BrainCard } from '../trading/BrainCard';
import { SignalList, SignalDetailModal, ProfitDisplay } from '../trading';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';

const StatCard = ({ title, value, icon: Icon, trend, color = 'blue' }) => {
  const colorClasses = {
    blue: 'text-[#3B82F6] bg-[#3B82F6]/10',
    green: 'text-[#00E396] bg-[#00E396]/10',
    red: 'text-[#FF4560] bg-[#FF4560]/10',
    amber: 'text-[#FEB019] bg-[#FEB019]/10'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 bg-[#0A0A0A] border border-white/5 rounded-lg card-hover"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-[#9CA3AF] uppercase tracking-wider">{title}</span>
        <div className={cn("p-2 rounded-lg", colorClasses[color])}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="flex items-end justify-between">
        <span className="font-mono text-2xl font-bold text-[#F3F4F6]">{value}</span>
        {trend !== undefined && (
          <span className={cn(
            "text-xs font-mono",
            trend >= 0 ? "text-[#00E396]" : "text-[#FF4560]"
          )}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
    </motion.div>
  );
};

export const Dashboard = () => {
  const { isConnected, marketData, signals: wsSignals } = useWebSocket();
  const [brains, setBrains] = useState([]);
  const [signals, setSignals] = useState({});
  const [performance, setPerformance] = useState(null);
  const [mt4Status, setMT4Status] = useState(null);
  const [selectedSignal, setSelectedSignal] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [brainsRes, signalsRes, perfRes, mt4Res] = await Promise.all([
          getBrains(),
          getSignals(),
          getPerformance(),
          getMT4Status()
        ]);
        
        setBrains(brainsRes.data);
        
        // Convert signals array to object keyed by pair
        const signalsObj = {};
        (signalsRes.data || []).forEach(s => {
          signalsObj[s.pair] = s;
        });
        setSignals(signalsObj);
        
        setPerformance(perfRes.data);
        setMT4Status(mt4Res.data);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Merge WebSocket signals with fetched signals
  useEffect(() => {
    if (Object.keys(wsSignals).length > 0) {
      setSignals(prev => ({ ...prev, ...wsSignals }));
    }
  }, [wsSignals]);

  const handleExecuteTrade = async (signal) => {
    try {
      await createTrade({
        signal_id: signal.id,
        pair: signal.pair,
        type: signal.signal,
        entry_price: signal.price,
        take_profit: signal.take_profit,
        stop_loss: signal.stop_loss,
        lot_size: signal.lot_size
      });
      
      toast.success(`${signal.signal} order placed for ${signal.pair}`);
      setSelectedSignal(null);
    } catch (error) {
      toast.error('Failed to execute trade');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#9CA3AF]">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] p-4 md:p-6" data-testid="dashboard">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-bold text-[#F3F4F6]">
            Six Brain Trading System
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            AI-Powered MT4 Expert Advisor
          </p>
        </div>
        <div className="flex items-center gap-4">
          {/* Connection Status */}
          <div className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-lg border",
            isConnected 
              ? "bg-[#00E396]/10 border-[#00E396]/30 text-[#00E396]"
              : "bg-[#FF4560]/10 border-[#FF4560]/30 text-[#FF4560]"
          )}>
            {isConnected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span className="text-xs font-mono">
              {isConnected ? 'CONNECTED' : 'DISCONNECTED'}
            </span>
          </div>
          
          {/* MT4 Status */}
          <div className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-lg border",
            mt4Status?.is_running
              ? "bg-[#3B82F6]/10 border-[#3B82F6]/30 text-[#3B82F6]"
              : "bg-[#9CA3AF]/10 border-[#9CA3AF]/30 text-[#9CA3AF]"
          )}>
            <Activity className="w-4 h-4" />
            <span className="text-xs font-mono">
              MT4: {mt4Status?.connected_clients || 0} EA{mt4Status?.connected_clients !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </header>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total P&L"
          value={<ProfitDisplay value={performance?.total_profit || 0} />}
          icon={DollarSign}
          color={performance?.total_profit >= 0 ? 'green' : 'red'}
        />
        <StatCard
          title="Win Rate"
          value={`${performance?.win_rate?.toFixed(1) || 0}%`}
          icon={Target}
          color="blue"
        />
        <StatCard
          title="Total Trades"
          value={performance?.total_trades || 0}
          icon={BarChart2}
          color="amber"
        />
        <StatCard
          title="Open Trades"
          value={performance?.open_trades || 0}
          icon={Clock}
          color="blue"
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Signals Section */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-xl font-semibold text-[#F3F4F6]">
              Live Signals
            </h2>
            <span className="text-xs text-[#6B7280] font-mono">
              Last update: {new Date().toLocaleTimeString()}
            </span>
          </div>
          <SignalList 
            signals={signals} 
            marketData={marketData}
            onSelect={setSelectedSignal}
          />
        </div>

        {/* Brains Section */}
        <div className="lg:col-span-4">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-5 h-5 text-[#3B82F6]" />
            <h2 className="font-heading text-xl font-semibold text-[#F3F4F6]">
              Six Brains
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {brains.map(brain => (
              <BrainCard key={brain.id} brain={brain} />
            ))}
          </div>
        </div>
      </div>

      {/* Signal Detail Modal */}
      <SignalDetailModal
        signal={selectedSignal}
        isOpen={!!selectedSignal}
        onClose={() => setSelectedSignal(null)}
        onExecute={handleExecuteTrade}
      />
    </div>
  );
};

export default Dashboard;
