import React, { useState } from 'react';

/**
 * SpikeAlert - Alert component for confusion spikes
 */
function SpikeAlert({ spike, onDismiss, onAnalyze }) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!spike) return null;

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  const confusionPercent = Math.round(spike.confusionRate * 100);
  const severityColor = spike.severity > 3 ? 'red' : spike.severity > 2 ? 'orange' : 'yellow';

  return (
    <div className={`
      bg-${severityColor}-50 border-2 border-${severityColor}-500
      rounded-xl p-4 shadow-lg pulse-alert
    `}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3 flex-1">
          <div className="text-3xl animate-bounce">⚠️</div>

          <div className="flex-1">
            <h3 className="font-bold text-gray-900 text-lg mb-1">
              Confusion Spike Detected
            </h3>

            <div className="space-y-1 text-sm">
              <p className="text-gray-700">
                <span className="font-semibold">Time:</span>{' '}
                {formatTime(spike.windowStart)} - {formatTime(spike.windowEnd)}
              </p>
              <p className="text-gray-700">
                <span className="font-semibold">Confusion Rate:</span>{' '}
                <span className="text-red-600 font-bold">{confusionPercent}%</span>
              </p>
              <p className="text-gray-700">
                <span className="font-semibold">Affected Students:</span> {spike.affectedStudents}
              </p>
              <p className="text-gray-700">
                <span className="font-semibold">Severity:</span> {spike.severity.toFixed(1)}σ above baseline
              </p>
            </div>

            {isExpanded && spike.emotionBreakdown && (
              <div className="mt-3 p-3 bg-white rounded-lg">
                <p className="font-semibold text-sm text-gray-900 mb-2">Emotion Breakdown:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(spike.emotionBreakdown).map(([emotion, count]) => (
                    <div key={emotion} className="flex justify-between">
                      <span className="text-gray-600">{emotion}:</span>
                      <span className="font-semibold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          onClick={onDismiss}
          className="ml-2 text-gray-500 hover:text-gray-700 text-xl"
          title="Dismiss"
        >
          ×
        </button>
      </div>

      <div className="flex gap-2 mt-4">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex-1 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
        >
          {isExpanded ? 'Show Less' : 'Show Details'}
        </button>

        {onAnalyze && (
          <button
            onClick={() => onAnalyze(spike)}
            className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm font-medium transition-colors"
          >
            🤖 Get AI Insights
          </button>
        )}
      </div>
    </div>
  );
}

export default SpikeAlert;
