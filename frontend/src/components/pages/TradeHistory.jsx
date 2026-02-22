import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  History, Filter, Download, X, ArrowUpRight, 
  ArrowDownRight, Clock, CheckCircle, XCircle
} from 'lucide-react';
import { getTrades } from '../../services/api';
import { Button } from '../ui/button';
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from '../ui/select';
import { ProfitDisplay, SignalBadge } from '../trading';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';

const TRADING_PAIRS = ["EURUSD", "GBPUSD", "USDCHF", "USDJPY", "XAUUSD", "BTCUSD"];

export const TradeHistory = () => {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    pair: ''
  });

  const fetchTrades = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.pair) params.pair = filters.pair;
      
      const response = await getTrades(params);
      setTrades(response.data || []);
    } catch (error) {
      console.error('Error fetching trades:', error);
      toast.error('Failed to load trades');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrades();
  }, [filters]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'OPEN':
        return <Clock className="w-4 h-4 text-[#FEB019]" />;
      case 'CLOSED':
        return <CheckCircle className="w-4 h-4 text-[#00E396]" />;
      case 'CANCELLED':
        return <XCircle className="w-4 h-4 text-[#FF4560]" />;
      default:
        return null;
    }
  };

  const decimals = (pair) => pair?.includes('JPY') ? 3 : 5;

  return (
    <div className="min-h-screen bg-[#050505] p-4 md:p-6" data-testid="trade-history">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <History className="w-6 h-6 text-[#3B82F6]" />
          <h1 className="font-heading text-2xl font-bold text-[#F3F4F6]">
            Trade History
          </h1>
        </div>
        
        {/* Filters */}
        <div className="flex items-center gap-3">
          <Select 
            value={filters.status} 
            onValueChange={(v) => setFilters(f => ({ ...f, status: v }))}
          >
            <SelectTrigger className="w-[140px] bg-[#0A0A0A] border-white/10">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Status</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
            </SelectContent>
          </Select>

          <Select 
            value={filters.pair} 
            onValueChange={(v) => setFilters(f => ({ ...f, pair: v }))}
          >
            <SelectTrigger className="w-[140px] bg-[#0A0A0A] border-white/10">
              <SelectValue placeholder="All Pairs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Pairs</SelectItem>
              {TRADING_PAIRS.map(pair => (
                <SelectItem key={pair} value={pair}>{pair}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setFilters({ status: '', pair: '' })}
            className="border-white/10"
          >
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#0A0A0A] border border-white/5 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5 bg-[#080808]">
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Pair
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Entry
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  TP / SL
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Lot Size
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  P&L
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Opened
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-[#6B7280]">
                    <div className="flex items-center justify-center gap-3">
                      <div className="w-5 h-5 border-2 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
                      Loading trades...
                    </div>
                  </td>
                </tr>
              ) : trades.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-[#6B7280]">
                    No trades found
                  </td>
                </tr>
              ) : (
                trades.map((trade, idx) => (
                  <motion.tr
                    key={trade.id || idx}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    className="border-b border-white/5 data-row"
                  >
                    <td className="px-4 py-3">
                      <span className="font-heading font-semibold text-[#F3F4F6]">
                        {trade.pair}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <SignalBadge signal={trade.type} size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm text-[#F3F4F6]">
                        {trade.entry_price?.toFixed(decimals(trade.pair))}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1 text-xs font-mono text-[#00E396]">
                          <ArrowUpRight className="w-3 h-3" />
                          {trade.take_profit?.toFixed(decimals(trade.pair))}
                        </span>
                        <span className="flex items-center gap-1 text-xs font-mono text-[#FF4560]">
                          <ArrowDownRight className="w-3 h-3" />
                          {trade.stop_loss?.toFixed(decimals(trade.pair))}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm text-[#F3F4F6]">
                        {trade.lot_size?.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ProfitDisplay value={trade.profit_loss || 0} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(trade.status)}
                        <span className={cn(
                          "text-xs font-mono",
                          trade.status === 'OPEN' && "text-[#FEB019]",
                          trade.status === 'CLOSED' && "text-[#00E396]"
                        )}>
                          {trade.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-mono text-[#6B7280]">
                        {trade.opened_at ? new Date(trade.opened_at).toLocaleString() : '-'}
                      </span>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TradeHistory;
