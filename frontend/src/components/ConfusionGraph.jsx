import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';

/**
 * ConfusionGraph - Real-time confusion rate visualization
 */
function ConfusionGraph({ data, spikes = [] }) {
  // Format timestamp for display
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">
            {formatTime(data.timestamp)}
          </p>
          <p className="text-sm text-red-600">
            Confusion: {Math.round(data.confusionRate * 100)}%
          </p>
          <p className="text-sm text-gray-600">
            Reactions: {data.totalReactions}
          </p>
        </div>
      );
    }
    return null;
  };

  // Mark spike regions
  const spikeRegions = spikes.map(spike => ({
    start: spike.windowStart,
    end: spike.windowEnd
  }));

  if (!data || data.length === 0) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
        <div className="text-center text-gray-500">
          <div className="text-4xl mb-2">📊</div>
          <p>Waiting for student reactions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="confusionGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={formatTime}
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <YAxis
            domain={[0, 1]}
            tickFormatter={(value) => `${Math.round(value * 100)}%`}
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="confusionRate"
            stroke="#ef4444"
            strokeWidth={2}
            fill="url(#confusionGradient)"
            animationDuration={300}
          />

          {/* Spike markers */}
          {spikes.map((spike, idx) => (
            <rect
              key={idx}
              x={spike.windowStart}
              width={spike.windowEnd - spike.windowStart}
              y={0}
              height="100%"
              fill="#fecaca"
              opacity={0.2}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded"></div>
          <span className="text-gray-700">Confusion Rate</span>
        </div>
        {spikes.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-200 rounded"></div>
            <span className="text-gray-700">Detected Spike</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default ConfusionGraph;
