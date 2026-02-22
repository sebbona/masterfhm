import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Area, AreaChart,
  BarChart, Bar
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#0A0A0A]/95 backdrop-blur-md border border-white/10 rounded-lg p-3 shadow-xl">
        <p className="text-xs text-[#9CA3AF] mb-1">{label}</p>
        {payload.map((entry, idx) => (
          <p key={idx} className="font-mono text-sm" style={{ color: entry.color }}>
            {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const PriceChart = ({ data, pair }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-[#6B7280]">
        No data available
      </div>
    );
  }

  const chartData = data.map(d => ({
    time: new Date(d.time).toLocaleTimeString(),
    price: d.close,
    high: d.high,
    low: d.low
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
          <XAxis 
            dataKey="time" 
            stroke="#6B7280" 
            fontSize={10}
            tick={{ fill: '#6B7280' }}
          />
          <YAxis 
            stroke="#6B7280" 
            fontSize={10}
            tick={{ fill: '#6B7280' }}
            domain={['auto', 'auto']}
            tickFormatter={(val) => val?.toFixed(pair?.includes('JPY') ? 2 : 4)}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="price"
            stroke="#3B82F6"
            fill="url(#priceGradient)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const PerformanceChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center text-[#6B7280]">
        No data available
      </div>
    );
  }

  return (
    <div className="h-[200px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
          <XAxis 
            dataKey="date" 
            stroke="#6B7280" 
            fontSize={10}
            tick={{ fill: '#6B7280' }}
          />
          <YAxis 
            stroke="#6B7280" 
            fontSize={10}
            tick={{ fill: '#6B7280' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar 
            dataKey="profit" 
            name="Profit"
            fill={(entry) => entry.profit >= 0 ? '#00E396' : '#FF4560'}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const WinRateChart = ({ data }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-[150px] flex items-center justify-center text-[#6B7280]">
        No data available
      </div>
    );
  }

  return (
    <div className="h-[150px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
          <XAxis 
            dataKey="date" 
            stroke="#6B7280" 
            fontSize={10}
            tick={{ fill: '#6B7280' }}
          />
          <YAxis 
            stroke="#6B7280" 
            fontSize={10}
            tick={{ fill: '#6B7280' }}
            domain={[0, 100]}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line 
            type="monotone"
            dataKey="win_rate"
            name="Win Rate %"
            stroke="#00E396"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PriceChart;
