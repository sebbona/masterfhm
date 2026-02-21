import { useState, useEffect, useCallback } from "react";
import "@/App.css";
import axios from "axios";
import { 
  LayoutDashboard, Cpu, History, Settings, TrendingUp, TrendingDown, 
  Wifi, WifiOff, RefreshCw, Play, Square, ChevronRight, Activity,
  DollarSign, BarChart3, Target, AlertTriangle, Clock, Zap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, AreaChart, Area
} from "recharts";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// ===================== COMPONENTS =====================

const Header = ({ mt4Connected, onConnect, onDisconnect }) => (
  <header className="h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-50">
    <div className="h-full px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Activity className="w-6 h-6 text-blue-500" />
          <h1 className="text-xl font-bold font-heading text-slate-100">
            MT4 Algo Trader
          </h1>
        </div>
        <Badge variant="outline" className="text-xs text-slate-400 border-slate-700">
          Vantage
        </Badge>
      </div>
      
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          {mt4Connected ? (
            <>
              <span className="status-dot online"></span>
              <span className="text-sm text-emerald-500">Connected</span>
            </>
          ) : (
            <>
              <span className="status-dot offline"></span>
              <span className="text-sm text-red-500">Disconnected</span>
            </>
          )}
        </div>
        
        <Button
          data-testid="mt4-connection-btn"
          variant={mt4Connected ? "destructive" : "default"}
          size="sm"
          onClick={mt4Connected ? onDisconnect : onConnect}
          className="gap-2"
        >
          {mt4Connected ? (
            <>
              <WifiOff className="w-4 h-4" />
              Disconnect
            </>
          ) : (
            <>
              <Wifi className="w-4 h-4" />
              Connect MT4
            </>
          )}
        </Button>
      </div>
    </div>
  </header>
);

const Ticker = ({ prices }) => (
  <div className="h-10 bg-slate-900/50 border-b border-slate-800 overflow-hidden">
    <div className="ticker-scroll h-full items-center gap-8 px-4">
      {[...prices, ...prices].map((p, i) => (
        <div key={i} className="flex items-center gap-3 whitespace-nowrap px-4">
          <span className="text-sm font-medium text-slate-300">{p.symbol}</span>
          <span className="font-mono text-sm text-slate-100">{p.bid?.toFixed(5)}</span>
          <span className={`text-xs font-mono ${p.change >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {p.change >= 0 ? '+' : ''}{p.change?.toFixed(2)}%
          </span>
        </div>
      ))}
    </div>
  </div>
);

const MetricCard = ({ label, value, change, icon: Icon, positive }) => (
  <div className="metric-card" data-testid={`metric-${label.toLowerCase().replace(/\s/g, '-')}`}>
    <div className="flex items-start justify-between">
      <div>
        <p className="metric-label">{label}</p>
        <p className={`metric-value mt-1 ${positive === true ? 'text-emerald-500' : positive === false ? 'text-red-500' : 'text-slate-100'}`}>
          {value}
        </p>
        {change !== undefined && (
          <p className={`text-xs mt-1 font-mono ${change >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {change >= 0 ? '+' : ''}{change}%
          </p>
        )}
      </div>
      {Icon && <Icon className="w-5 h-5 text-slate-500" />}
    </div>
  </div>
);

const PriceChart = ({ symbol, candles }) => {
  const chartData = candles.slice(-50).map((c, i) => ({
    time: i,
    price: c.close,
    high: c.high,
    low: c.low
  }));

  return (
    <Card className="h-full bg-slate-900/40 border-slate-800">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-heading text-slate-100">{symbol}</CardTitle>
          <div className="flex gap-2">
            {['M1', 'M5', 'M15', 'H1', 'H4', 'D1'].map(tf => (
              <Button 
                key={tf} 
                variant="ghost" 
                size="sm" 
                className="text-xs px-2 py-1 h-7 text-slate-400 hover:text-slate-100"
                data-testid={`timeframe-${tf}`}
              >
                {tf}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent className="h-[calc(100%-60px)]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="time" stroke="#64748b" tick={{ fill: '#64748b', fontSize: 10 }} />
            <YAxis domain={['auto', 'auto']} stroke="#64748b" tick={{ fill: '#64748b', fontSize: 10 }} />
            <Tooltip 
              contentStyle={{ 
                background: '#0f172a', 
                border: '1px solid #1e293b',
                borderRadius: '4px',
                color: '#f8fafc'
              }}
            />
            <Area 
              type="monotone" 
              dataKey="price" 
              stroke="#3b82f6" 
              fillOpacity={1} 
              fill="url(#colorPrice)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

const SignalCard = ({ signal, onExecute }) => (
  <div 
    className="signal-card p-3 bg-slate-900/60 border border-slate-800 rounded-sm animate-slide-up"
    data-testid={`signal-${signal.id}`}
  >
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <Badge 
          className={signal.side === 'BUY' 
            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
            : 'bg-red-500/10 text-red-500 border-red-500/20'
          }
        >
          {signal.side}
        </Badge>
        <span className="font-medium text-slate-200">{signal.symbol}</span>
      </div>
      <span className="text-xs text-slate-500">{signal.timeframe}</span>
    </div>
    
    <div className="grid grid-cols-3 gap-2 text-xs mb-2">
      <div>
        <p className="text-slate-500">Entry</p>
        <p className="font-mono text-slate-200">{signal.entry_price?.toFixed(5)}</p>
      </div>
      <div>
        <p className="text-slate-500">SL</p>
        <p className="font-mono text-red-400">{signal.stop_loss?.toFixed(5)}</p>
      </div>
      <div>
        <p className="text-slate-500">TP</p>
        <p className="font-mono text-emerald-400">{signal.take_profit?.toFixed(5)}</p>
      </div>
    </div>
    
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-500">{signal.strategy}</span>
        <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div 
            className="h-full bg-blue-500 rounded-full" 
            style={{ width: `${signal.confidence * 100}%` }}
          />
        </div>
        <span className="text-xs text-slate-400">{Math.round(signal.confidence * 100)}%</span>
      </div>
      <Button 
        size="sm" 
        className="h-7 text-xs gap-1"
        onClick={() => onExecute(signal.id)}
        data-testid={`execute-signal-${signal.id}`}
      >
        <Play className="w-3 h-3" />
        Execute
      </Button>
    </div>
  </div>
);

const StrategyRow = ({ strategy, onToggle }) => (
  <div 
    className="flex items-center justify-between p-3 border-b border-slate-800 hover:bg-slate-800/30 transition-colors"
    data-testid={`strategy-${strategy.id}`}
  >
    <div className="flex items-center gap-3">
      <Switch 
        checked={strategy.enabled}
        onCheckedChange={() => onToggle(strategy.id)}
        data-testid={`strategy-toggle-${strategy.id}`}
      />
      <div>
        <p className="text-sm font-medium text-slate-200">{strategy.name}</p>
        <p className="text-xs text-slate-500">{strategy.timeframes?.join(', ')}</p>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <Badge variant="outline" className="text-xs text-slate-400 border-slate-700">
        {strategy.risk_percent}% Risk
      </Badge>
      <ChevronRight className="w-4 h-4 text-slate-600" />
    </div>
  </div>
);

const TradeRow = ({ trade, onClose }) => {
  const pnl = trade.pnl || 0;
  const isPositive = pnl >= 0;
  
  return (
    <tr className="hover:bg-slate-800/30 transition-colors" data-testid={`trade-${trade.id}`}>
      <td className="py-2 px-3">
        <div className="flex items-center gap-2">
          <Badge 
            className={trade.side === 'BUY' 
              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-xs' 
              : 'bg-red-500/10 text-red-500 border-red-500/20 text-xs'
            }
          >
            {trade.side}
          </Badge>
          <span className="text-sm text-slate-200">{trade.symbol}</span>
        </div>
      </td>
      <td className="py-2 px-3 font-mono text-sm text-slate-300">{trade.lot_size}</td>
      <td className="py-2 px-3 font-mono text-sm text-slate-300">{trade.entry_price?.toFixed(5)}</td>
      <td className="py-2 px-3 font-mono text-sm text-red-400">{trade.stop_loss?.toFixed(5)}</td>
      <td className="py-2 px-3 font-mono text-sm text-emerald-400">{trade.take_profit?.toFixed(5)}</td>
      <td className={`py-2 px-3 font-mono text-sm ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
        {isPositive ? '+' : ''}{pnl.toFixed(2)}
      </td>
      <td className="py-2 px-3">
        {trade.status === 'OPEN' && (
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-6 text-xs text-slate-400 hover:text-red-400"
            onClick={() => onClose(trade.id)}
            data-testid={`close-trade-${trade.id}`}
          >
            <Square className="w-3 h-3 mr-1" />
            Close
          </Button>
        )}
      </td>
    </tr>
  );
};

// ===================== MAIN APP =====================

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [mt4Connected, setMt4Connected] = useState(false);
  const [prices, setPrices] = useState([]);
  const [candles, setCandles] = useState([]);
  const [selectedSymbol, setSelectedSymbol] = useState("EURUSD");
  const [account, setAccount] = useState({});
  const [strategies, setStrategies] = useState([]);
  const [signals, setSignals] = useState([]);
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch initial data
  const fetchData = useCallback(async () => {
    try {
      const [pricesRes, accountRes, strategiesRes, signalsRes, tradesRes, candlesRes] = await Promise.all([
        axios.get(`${API}/market/prices`),
        axios.get(`${API}/account`),
        axios.get(`${API}/strategies`),
        axios.get(`${API}/signals?limit=10`),
        axios.get(`${API}/trades`),
        axios.get(`${API}/market/candles/${selectedSymbol}?timeframe=H1&count=100`)
      ]);
      
      setPrices(pricesRes.data);
      setAccount(accountRes.data);
      setStrategies(strategiesRes.data);
      setSignals(signalsRes.data);
      setTrades(tradesRes.data);
      setCandles(candlesRes.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
      setLoading(false);
    }
  }, [selectedSymbol]);

  useEffect(() => {
    fetchData();
    
    // Refresh data every 5 seconds
    const interval = setInterval(() => {
      fetchData();
    }, 5000);
    
    return () => clearInterval(interval);
  }, [fetchData]);

  // MT4 Connection
  const handleConnect = async () => {
    try {
      await axios.post(`${API}/mt4/connect`);
      setMt4Connected(true);
    } catch (error) {
      console.error("Connection error:", error);
    }
  };

  const handleDisconnect = async () => {
    try {
      await axios.post(`${API}/mt4/disconnect`);
      setMt4Connected(false);
    } catch (error) {
      console.error("Disconnection error:", error);
    }
  };

  // Strategy toggle
  const handleToggleStrategy = async (strategyId) => {
    try {
      await axios.post(`${API}/strategies/${strategyId}/toggle`);
      setStrategies(prev => prev.map(s => 
        s.id === strategyId ? { ...s, enabled: !s.enabled } : s
      ));
    } catch (error) {
      console.error("Toggle error:", error);
    }
  };

  // Generate signals
  const handleGenerateSignals = async () => {
    try {
      const response = await axios.post(`${API}/signals/generate`);
      if (response.data.length > 0) {
        setSignals(prev => [...response.data, ...prev].slice(0, 20));
      }
    } catch (error) {
      console.error("Generate signals error:", error);
    }
  };

  // Execute trade from signal
  const handleExecuteSignal = async (signalId) => {
    try {
      const response = await axios.post(`${API}/trades?signal_id=${signalId}`);
      setTrades(prev => [response.data, ...prev]);
      fetchData();
    } catch (error) {
      console.error("Execute error:", error);
    }
  };

  // Close trade
  const handleCloseTrade = async (tradeId) => {
    try {
      await axios.post(`${API}/trades/${tradeId}/close`);
      fetchData();
    } catch (error) {
      console.error("Close trade error:", error);
    }
  };

  const openTrades = trades.filter(t => t.status === 'OPEN');
  const winRate = account.total_trades > 0 
    ? ((account.winning_trades / account.total_trades) * 100).toFixed(1) 
    : '0.0';

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-6 h-6 text-blue-500 animate-spin" />
          <span className="text-slate-400">Loading trading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <Header 
        mt4Connected={mt4Connected}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
      />
      
      <Ticker prices={prices} />
      
      <div className="flex">
        {/* Sidebar Navigation */}
        <nav className="w-16 lg:w-56 border-r border-slate-800 min-h-[calc(100vh-104px)] p-2 lg:p-4">
          <div className="space-y-1">
            {[
              { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
              { id: 'strategies', icon: Cpu, label: 'Strategies' },
              { id: 'history', icon: History, label: 'History' },
              { id: 'settings', icon: Settings, label: 'Settings' },
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`nav-item w-full justify-center lg:justify-start ${activeTab === item.id ? 'active' : ''}`}
                data-testid={`nav-${item.id}`}
              >
                <item.icon className="w-5 h-5" />
                <span className="hidden lg:inline">{item.label}</span>
              </button>
            ))}
          </div>
        </nav>
        
        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Metrics Row */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <MetricCard 
                  label="Balance" 
                  value={`$${account.balance?.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                  icon={DollarSign}
                />
                <MetricCard 
                  label="Equity" 
                  value={`$${account.equity?.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                  icon={BarChart3}
                />
                <MetricCard 
                  label="Today P/L" 
                  value={`$${account.today_pnl?.toFixed(2)}`}
                  positive={account.today_pnl >= 0}
                  icon={account.today_pnl >= 0 ? TrendingUp : TrendingDown}
                />
                <MetricCard 
                  label="Win Rate" 
                  value={`${winRate}%`}
                  icon={Target}
                />
                <MetricCard 
                  label="Open Trades" 
                  value={openTrades.length}
                  icon={Activity}
                />
              </div>
              
              {/* Main Grid */}
              <div className="grid grid-cols-12 gap-4">
                {/* Chart */}
                <div className="col-span-12 lg:col-span-8 h-[400px]">
                  <PriceChart symbol={selectedSymbol} candles={candles} />
                </div>
                
                {/* Signals Panel */}
                <div className="col-span-12 lg:col-span-4">
                  <Card className="h-[400px] bg-slate-900/40 border-slate-800">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-heading text-slate-100 flex items-center gap-2">
                          <Zap className="w-4 h-4 text-yellow-500" />
                          Live Signals
                        </CardTitle>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={handleGenerateSignals}
                          className="h-7 text-xs gap-1 border-slate-700"
                          data-testid="generate-signals-btn"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Scan
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[320px] pr-4">
                        <div className="space-y-3">
                          {signals.length === 0 ? (
                            <div className="text-center py-8 text-slate-500">
                              <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                              <p className="text-sm">No signals yet</p>
                              <p className="text-xs">Click Scan to analyze markets</p>
                            </div>
                          ) : (
                            signals.map(signal => (
                              <SignalCard 
                                key={signal.id}
                                signal={signal}
                                onExecute={handleExecuteSignal}
                              />
                            ))
                          )}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>
                
                {/* Active Positions */}
                <div className="col-span-12">
                  <Card className="bg-slate-900/40 border-slate-800">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-heading text-slate-100 flex items-center gap-2">
                        <Activity className="w-4 h-4 text-blue-500" />
                        Active Positions
                        <Badge variant="outline" className="ml-2 text-xs border-slate-700">
                          {openTrades.length}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className="trading-table">
                          <thead>
                            <tr>
                              <th>Symbol</th>
                              <th>Lots</th>
                              <th>Entry</th>
                              <th>SL</th>
                              <th>TP</th>
                              <th>P/L</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {openTrades.length === 0 ? (
                              <tr>
                                <td colSpan="7" className="text-center py-8 text-slate-500">
                                  No open positions
                                </td>
                              </tr>
                            ) : (
                              openTrades.map(trade => (
                                <TradeRow 
                                  key={trade.id}
                                  trade={trade}
                                  onClose={handleCloseTrade}
                                />
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
              
              {/* Symbol Selector */}
              <div className="flex gap-2 flex-wrap">
                {['EURUSD', 'USDCHF', 'GBPUSD', 'USDJPY', 'BTCUSD', 'XAUUSD'].map(sym => (
                  <Button
                    key={sym}
                    variant={selectedSymbol === sym ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedSymbol(sym)}
                    className={selectedSymbol === sym ? "" : "border-slate-700 text-slate-400"}
                    data-testid={`symbol-${sym}`}
                  >
                    {sym}
                  </Button>
                ))}
              </div>
            </div>
          )}
          
          {activeTab === 'strategies' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold font-heading text-slate-100">Trading Strategies</h2>
                <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                  {strategies.filter(s => s.enabled).length} Active
                </Badge>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {strategies.map(strategy => (
                  <Card key={strategy.id} className="bg-slate-900/40 border-slate-800">
                    <CardContent className="p-0">
                      <StrategyRow strategy={strategy} onToggle={handleToggleStrategy} />
                      <div className="p-3 text-xs text-slate-500">
                        {strategy.description}
                      </div>
                      <div className="px-3 pb-3 flex gap-2 flex-wrap">
                        {strategy.symbols?.map(sym => (
                          <Badge key={sym} variant="outline" className="text-xs border-slate-700 text-slate-400">
                            {sym}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
          
          {activeTab === 'history' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold font-heading text-slate-100">Trade History</h2>
              
              <Card className="bg-slate-900/40 border-slate-800">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="trading-table">
                      <thead>
                        <tr>
                          <th>Symbol</th>
                          <th>Side</th>
                          <th>Lots</th>
                          <th>Entry</th>
                          <th>Exit</th>
                          <th>P/L</th>
                          <th>Status</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {trades.map(trade => (
                          <tr key={trade.id} className="hover:bg-slate-800/30" data-testid={`history-trade-${trade.id}`}>
                            <td className="py-3 px-4 text-slate-200">{trade.symbol}</td>
                            <td className="py-3 px-4">
                              <Badge 
                                className={trade.side === 'BUY' 
                                  ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                                  : 'bg-red-500/10 text-red-500 border-red-500/20'
                                }
                              >
                                {trade.side}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-300">{trade.lot_size}</td>
                            <td className="py-3 px-4 font-mono text-slate-300">{trade.entry_price?.toFixed(5)}</td>
                            <td className="py-3 px-4 font-mono text-slate-300">{trade.current_price?.toFixed(5) || '-'}</td>
                            <td className={`py-3 px-4 font-mono ${trade.pnl >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                              {trade.pnl >= 0 ? '+' : ''}{trade.pnl?.toFixed(2) || '0.00'}
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant="outline" className={
                                trade.status === 'OPEN' 
                                  ? 'border-blue-500/20 text-blue-400' 
                                  : 'border-slate-700 text-slate-400'
                              }>
                                {trade.status}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-500">
                              {new Date(trade.opened_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
          
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold font-heading text-slate-100">Settings</h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-slate-900/40 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-base font-heading text-slate-100 flex items-center gap-2">
                      <Wifi className="w-4 h-4" />
                      MT4 Connection
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-xs text-slate-500 uppercase tracking-wider">Broker</label>
                      <p className="text-slate-200 font-medium">Vantage</p>
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 uppercase tracking-wider">Status</label>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`status-dot ${mt4Connected ? 'online' : 'offline'}`}></span>
                        <span className={mt4Connected ? 'text-emerald-500' : 'text-red-500'}>
                          {mt4Connected ? 'Connected' : 'Disconnected'}
                        </span>
                      </div>
                    </div>
                    <Separator className="bg-slate-800" />
                    <div className="pt-2">
                      <p className="text-xs text-slate-500 mb-4">
                        Mode: Simulation (Real MT4 requires local bridge installation)
                      </p>
                      <Button 
                        onClick={mt4Connected ? handleDisconnect : handleConnect}
                        variant={mt4Connected ? "destructive" : "default"}
                        className="w-full"
                        data-testid="settings-connection-btn"
                      >
                        {mt4Connected ? 'Disconnect' : 'Connect to MT4'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-slate-900/40 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-base font-heading text-slate-100 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-500" />
                      Risk Management
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-slate-500 uppercase tracking-wider">Max Risk/Trade</label>
                        <p className="text-slate-200 font-mono text-lg">1.0%</p>
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 uppercase tracking-wider">Max Open Trades</label>
                        <p className="text-slate-200 font-mono text-lg">5</p>
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 uppercase tracking-wider">Daily Loss Limit</label>
                        <p className="text-slate-200 font-mono text-lg">$500</p>
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 uppercase tracking-wider">Default Lot Size</label>
                        <p className="text-slate-200 font-mono text-lg">0.01</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
