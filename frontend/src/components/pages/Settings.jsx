import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Save, Shield, AlertTriangle } from 'lucide-react';
import { getRiskSettings, updateRiskSettings, getStrategies } from '../../services/api';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';

const TRADING_PAIRS = ["EURUSD", "GBPUSD", "USDCHF", "USDJPY", "XAUUSD", "BTCUSD"];
const TRADING_STYLES = ["SCALP", "DAY", "SWING"];

export const Settings = () => {
  const [settings, setSettings] = useState({
    risk_per_trade: 2,
    max_daily_loss: 5,
    max_open_trades: 5,
    enabled_pairs: TRADING_PAIRS,
    trading_styles: TRADING_STYLES
  });
  const [strategies, setStrategies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [settingsRes, strategiesRes] = await Promise.all([
          getRiskSettings(),
          getStrategies()
        ]);
        
        setSettings({
          risk_per_trade: settingsRes.data.risk_per_trade || 2,
          max_daily_loss: settingsRes.data.max_daily_loss || 5,
          max_open_trades: settingsRes.data.max_open_trades || 5,
          enabled_pairs: settingsRes.data.enabled_pairs || TRADING_PAIRS,
          trading_styles: settingsRes.data.trading_styles || TRADING_STYLES
        });
        setStrategies(strategiesRes.data || []);
      } catch (error) {
        console.error('Error fetching settings:', error);
        toast.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateRiskSettings(settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const togglePair = (pair) => {
    setSettings(s => ({
      ...s,
      enabled_pairs: s.enabled_pairs.includes(pair)
        ? s.enabled_pairs.filter(p => p !== pair)
        : [...s.enabled_pairs, pair]
    }));
  };

  const toggleStyle = (style) => {
    setSettings(s => ({
      ...s,
      trading_styles: s.trading_styles.includes(style)
        ? s.trading_styles.filter(st => st !== style)
        : [...s.trading_styles, style]
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#9CA3AF]">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] p-4 md:p-6" data-testid="settings">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <SettingsIcon className="w-6 h-6 text-[#3B82F6]" />
          <h1 className="font-heading text-2xl font-bold text-[#F3F4F6]">
            Settings
          </h1>
        </div>
        
        <Button 
          onClick={handleSave}
          disabled={saving}
          className="bg-[#3B82F6] hover:bg-[#3B82F6]/90"
          data-testid="save-settings-btn"
        >
          {saving ? (
            <span className="flex items-center gap-2">
              <span className="animate-spin">⟳</span>
              Saving...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Save className="w-4 h-4" />
              Save Settings
            </span>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Management */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-[#0A0A0A] border border-white/5 rounded-lg"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-[#FF4560]/10 rounded-lg">
              <Shield className="w-5 h-5 text-[#FF4560]" />
            </div>
            <div>
              <h2 className="font-heading font-semibold text-[#F3F4F6]">
                Risk Management
              </h2>
              <p className="text-xs text-[#6B7280]">
                Configure your risk parameters
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Risk Per Trade */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm text-[#9CA3AF]">Risk Per Trade</Label>
                <span className="font-mono text-sm text-[#F3F4F6]">
                  {settings.risk_per_trade}%
                </span>
              </div>
              <Slider
                value={[settings.risk_per_trade]}
                onValueChange={([v]) => setSettings(s => ({ ...s, risk_per_trade: v }))}
                min={0.5}
                max={10}
                step={0.5}
                className="py-2"
              />
              <p className="text-xs text-[#6B7280] mt-1">
                Percentage of account to risk per trade
              </p>
            </div>

            {/* Max Daily Loss */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm text-[#9CA3AF]">Max Daily Loss</Label>
                <span className="font-mono text-sm text-[#F3F4F6]">
                  {settings.max_daily_loss}%
                </span>
              </div>
              <Slider
                value={[settings.max_daily_loss]}
                onValueChange={([v]) => setSettings(s => ({ ...s, max_daily_loss: v }))}
                min={1}
                max={20}
                step={1}
                className="py-2"
              />
              <p className="text-xs text-[#6B7280] mt-1">
                Stop trading after this daily loss percentage
              </p>
            </div>

            {/* Max Open Trades */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm text-[#9CA3AF]">Max Open Trades</Label>
                <span className="font-mono text-sm text-[#F3F4F6]">
                  {settings.max_open_trades}
                </span>
              </div>
              <Slider
                value={[settings.max_open_trades]}
                onValueChange={([v]) => setSettings(s => ({ ...s, max_open_trades: v }))}
                min={1}
                max={20}
                step={1}
                className="py-2"
              />
              <p className="text-xs text-[#6B7280] mt-1">
                Maximum number of concurrent open trades
              </p>
            </div>
          </div>
        </motion.div>

        {/* Trading Pairs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 bg-[#0A0A0A] border border-white/5 rounded-lg"
        >
          <h2 className="font-heading font-semibold text-[#F3F4F6] mb-4">
            Trading Pairs
          </h2>
          <p className="text-xs text-[#6B7280] mb-4">
            Select which pairs the system should trade
          </p>
          
          <div className="grid grid-cols-2 gap-3">
            {TRADING_PAIRS.map(pair => (
              <button
                key={pair}
                onClick={() => togglePair(pair)}
                className={cn(
                  "p-3 rounded-lg border transition-all duration-200",
                  settings.enabled_pairs.includes(pair)
                    ? "bg-[#3B82F6]/10 border-[#3B82F6]/30 text-[#F3F4F6]"
                    : "bg-[#121212] border-white/5 text-[#6B7280]"
                )}
              >
                <span className="font-heading font-semibold">{pair}</span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Trading Styles */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 bg-[#0A0A0A] border border-white/5 rounded-lg"
        >
          <h2 className="font-heading font-semibold text-[#F3F4F6] mb-4">
            Trading Styles
          </h2>
          <p className="text-xs text-[#6B7280] mb-4">
            Select which trading styles to use
          </p>
          
          <div className="grid grid-cols-3 gap-3">
            {TRADING_STYLES.map(style => (
              <button
                key={style}
                onClick={() => toggleStyle(style)}
                className={cn(
                  "p-4 rounded-lg border transition-all duration-200 text-center",
                  settings.trading_styles.includes(style)
                    ? "bg-[#00E396]/10 border-[#00E396]/30 text-[#00E396]"
                    : "bg-[#121212] border-white/5 text-[#6B7280]"
                )}
              >
                <span className="font-heading font-semibold text-sm">{style}</span>
              </button>
            ))}
          </div>
        </motion.div>

        {/* Strategies */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-6 bg-[#0A0A0A] border border-white/5 rounded-lg"
        >
          <h2 className="font-heading font-semibold text-[#F3F4F6] mb-4">
            Active Strategies
          </h2>
          <p className="text-xs text-[#6B7280] mb-4">
            The 10 strategies powering the trading system
          </p>
          
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
            {strategies.map((strategy, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 bg-[#121212] rounded-lg"
              >
                <div>
                  <p className="text-sm text-[#F3F4F6]">{strategy.name}</p>
                  <p className="text-xs text-[#6B7280]">{strategy.style}</p>
                </div>
                <span className="font-mono text-sm text-[#00E396]">
                  {strategy.accuracy?.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Warning */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-6 p-4 bg-[#FEB019]/10 border border-[#FEB019]/30 rounded-lg flex items-start gap-3"
      >
        <AlertTriangle className="w-5 h-5 text-[#FEB019] flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold text-[#FEB019] mb-1">Risk Warning</h3>
          <p className="text-sm text-[#9CA3AF]">
            Trading forex and CFDs carries a high level of risk and may not be suitable for all investors. 
            You may lose more than your initial investment. Past performance is not indicative of future results. 
            Always use proper risk management and never trade with money you cannot afford to lose.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Settings;
