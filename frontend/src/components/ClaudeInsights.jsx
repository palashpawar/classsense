import React, { useState } from 'react';

/**
 * ClaudeInsights - Display AI-generated insights from Claude
 */
function ClaudeInsights({ analysis, loading = false, error = null }) {
  const [expandedSections, setExpandedSections] = useState({
    confusion: true,
    questions: true,
    misconceptions: false,
    examples: false
  });

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  if (loading) {
    return (
      <div className="bg-white border border-gray-300 rounded-xl p-6">
        <div className="flex items-center justify-center space-x-3">
          <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Claude is analyzing patterns...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-300 rounded-xl p-6">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <h3 className="font-bold text-red-900 mb-1">Analysis Error</h3>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!analysis || !analysis.patterns) {
    return (
      <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-6 text-center">
        <div className="text-4xl mb-2">🤖</div>
        <p className="text-gray-600">No insights available yet</p>
        <p className="text-sm text-gray-500 mt-1">Request analysis to see AI-generated insights</p>
      </div>
    );
  }

  const { patterns, confidence, data_quality } = analysis;

  // Confidence badge color
  const confidenceColor = confidence > 0.7 ? 'green' : confidence > 0.4 ? 'yellow' : 'red';

  return (
    <div className="bg-white border border-gray-300 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🤖</span>
            <h3 className="font-bold text-lg">Claude Insights</h3>
          </div>
          <div className={`px-3 py-1 bg-${confidenceColor}-500 rounded-full text-xs font-semibold`}>
            {Math.round(confidence * 100)}% confidence
          </div>
        </div>
        {data_quality && (
          <p className="text-sm text-purple-100 mt-2">
            Sample: {data_quality.sample_size} reactions
          </p>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Confusion Clusters */}
        {patterns.confusion_clusters && patterns.confusion_clusters.length > 0 && (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => toggleSection('confusion')}
              className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 flex items-center justify-between transition-colors"
            >
              <span className="font-semibold text-gray-900">
                🔍 Confusion Clusters ({patterns.confusion_clusters.length})
              </span>
              <span className="text-gray-500">{expandedSections.confusion ? '▲' : '▼'}</span>
            </button>

            {expandedSections.confusion && (
              <div className="p-4 space-y-3">
                {patterns.confusion_clusters.map((cluster, idx) => (
                  <div key={idx} className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-sm font-semibold text-gray-900">{cluster.timeframe}</span>
                      <span className="text-xs px-2 py-1 bg-yellow-200 text-yellow-800 rounded-full">
                        {Math.round(cluster.severity * 100)}% severe
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{cluster.likely_cause}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Confidence: {Math.round(cluster.confidence * 100)}%
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Student Questions */}
        {patterns.student_questions && patterns.student_questions.length > 0 && (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => toggleSection('questions')}
              className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 flex items-center justify-between transition-colors"
            >
              <span className="font-semibold text-gray-900">
                💬 Likely Student Questions ({patterns.student_questions.length})
              </span>
              <span className="text-gray-500">{expandedSections.questions ? '▲' : '▼'}</span>
            </button>

            {expandedSections.questions && (
              <div className="p-4 space-y-3">
                {patterns.student_questions.map((q, idx) => (
                  <div key={idx} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm font-medium text-gray-900 mb-1">"{q.question}"</p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">
                        Signals: {q.supporting_signals.join(', ')}
                      </span>
                      <span className="text-gray-500">
                        {Math.round(q.confidence * 100)}% confidence
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Misconceptions */}
        {patterns.misconceptions && patterns.misconceptions.length > 0 && (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => toggleSection('misconceptions')}
              className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 flex items-center justify-between transition-colors"
            >
              <span className="font-semibold text-gray-900">
                🧩 Possible Misconceptions ({patterns.misconceptions.length})
              </span>
              <span className="text-gray-500">{expandedSections.misconceptions ? '▲' : '▼'}</span>
            </button>

            {expandedSections.misconceptions && (
              <div className="p-4 space-y-3">
                {patterns.misconceptions.map((m, idx) => (
                  <div key={idx} className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                    <p className="text-sm font-medium text-gray-900 mb-1">{m.misconception}</p>
                    <p className="text-xs text-gray-600 mb-1">Evidence: {m.evidence}</p>
                    <p className="text-xs text-gray-500">
                      Confidence: {Math.round(m.confidence * 100)}%
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Example Suggestions */}
        {patterns.example_suggestions && patterns.example_suggestions.length > 0 && (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => toggleSection('examples')}
              className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 flex items-center justify-between transition-colors"
            >
              <span className="font-semibold text-gray-900">
                💡 Example Suggestions ({patterns.example_suggestions.length})
              </span>
              <span className="text-gray-500">{expandedSections.examples ? '▲' : '▼'}</span>
            </button>

            {expandedSections.examples && (
              <div className="p-4 space-y-3">
                {patterns.example_suggestions.map((ex, idx) => (
                  <div key={idx} className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm font-semibold text-gray-900 mb-1">
                      {ex.type.charAt(0).toUpperCase() + ex.type.slice(1)} Example
                    </p>
                    <p className="text-xs text-gray-700">{ex.rationale}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Confidence: {Math.round(ex.confidence * 100)}%
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer - Data Limitations */}
      {data_quality && data_quality.limitations && data_quality.limitations.length > 0 && (
        <div className="bg-gray-50 border-t border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-700 mb-2">⚠️ Limitations:</p>
          <ul className="text-xs text-gray-600 space-y-1">
            {data_quality.limitations.map((limitation, idx) => (
              <li key={idx}>• {limitation}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default ClaudeInsights;
