import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import ConfusionGraph from '../components/ConfusionGraph';
import EmotionStream from '../components/EmotionStream';
import SpikeAlert from '../components/SpikeAlert';
import ClaudeInsights from '../components/ClaudeInsights';
import {
  WebSocketClient,
  getReactions,
  getAggregatedData,
  detectSpikes,
  requestRealtimeAnalysis,
  requestSpikeAnalysis
} from '../services/api';

/**
 * ProfessorDashboard - Real-time classroom comprehension monitoring
 */
function ProfessorDashboard() {
  const { sessionId } = useParams();

  // State
  const [reactions, setReactions] = useState([]);
  const [aggregatedData, setAggregatedData] = useState([]);
  const [spikes, setSpikes] = useState([]);
  const [currentSpike, setCurrentSpike] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [autoAnalysis, setAutoAnalysis] = useState(false);
  const [lastAnalysisTime, setLastAnalysisTime] = useState(0);

  // WebSocket client
  const [wsClient] = useState(() => {
    return new WebSocketClient(sessionId, {
      onConnect: () => setWsConnected(true),
      onDisconnect: () => setWsConnected(false),
      onNewReaction: (reaction) => {
        setReactions(prev => [...prev, reaction]);
      },
      onRealtimeAnalysis: (data) => {
        setAnalysis(data);
        setAnalysisLoading(false);
      },
      onSpikeAnalysis: (data) => {
        setAnalysis(data.analysis);
        setAnalysisLoading(false);
      }
    });
  });

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      const [reactionsRes, aggregatedRes, spikesRes] = await Promise.all([
        getReactions(sessionId),
        getAggregatedData(sessionId, 30000),
        detectSpikes(sessionId)
      ]);

      setReactions(reactionsRes.reactions || []);
      setAggregatedData(aggregatedRes.data || []);
      setSpikes(spikesRes.spikes || []);

      // Show most recent spike if exists
      if (spikesRes.spikes && spikesRes.spikes.length > 0) {
        setCurrentSpike(spikesRes.spikes[spikesRes.spikes.length - 1]);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  }, [sessionId]);

  // Initialize
  useEffect(() => {
    loadData();
    wsClient.connect();

    return () => {
      wsClient.close();
    };
  }, [loadData, wsClient]);

  // Auto-refresh aggregated data when new reactions come in
  useEffect(() => {
    if (reactions.length > 0) {
      const refreshData = async () => {
        try {
          const [aggregatedRes, spikesRes] = await Promise.all([
            getAggregatedData(sessionId, 30000),
            detectSpikes(sessionId)
          ]);

          setAggregatedData(aggregatedRes.data || []);

          // Check for new spikes
          const newSpikes = spikesRes.spikes || [];
          if (newSpikes.length > spikes.length) {
            const latestSpike = newSpikes[newSpikes.length - 1];
            setCurrentSpike(latestSpike);

            // Auto-analyze if enabled
            if (autoAnalysis) {
              handleSpikeAnalysis(latestSpike);
            }
          }
          setSpikes(newSpikes);
        } catch (error) {
          console.error('Error refreshing data:', error);
        }
      };

      refreshData();
    }
  }, [reactions.length, sessionId]);

  // Request realtime analysis
  const handleRealtimeAnalysis = async () => {
    // Throttle analysis requests (max once per 10 seconds)
    const now = Date.now();
    if (now - lastAnalysisTime < 10000) {
      return;
    }

    setAnalysisLoading(true);
    setAnalysisError(null);
    setLastAnalysisTime(now);

    try {
      const result = await requestRealtimeAnalysis(sessionId, 60000);
      setAnalysis(result.analysis);
    } catch (error) {
      console.error('Error getting analysis:', error);
      setAnalysisError(error.message);
    } finally {
      setAnalysisLoading(false);
    }
  };

  // Analyze specific spike
  const handleSpikeAnalysis = async (spike) => {
    setAnalysisLoading(true);
    setAnalysisError(null);

    try {
      const result = await requestSpikeAnalysis(sessionId, spike);
      setAnalysis(result.analysis);
    } catch (error) {
      console.error('Error analyzing spike:', error);
      setAnalysisError(error.message);
    } finally {
      setAnalysisLoading(false);
    }
  };

  // Calculate stats
  const totalReactions = reactions.length;
  const confusionEmotions = ['confused', 'too_fast', 'lost', 'need_example'];
  const confusionCount = reactions.filter(r => confusionEmotions.includes(r.emotion)).length;
  const confusionRate = totalReactions > 0 ? confusionCount / totalReactions : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-1">ClassSense Dashboard</h1>
              <p className="text-purple-100">Real-time classroom comprehension monitoring</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-lg">
                <div className={`w-3 h-3 rounded-full ${wsConnected ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
                <span className="text-sm font-medium">
                  {wsConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>
              <Link
                to="/"
                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
              >
                Exit
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-sm text-gray-600 mb-1">Total Reactions</p>
            <p className="text-3xl font-bold text-gray-900">{totalReactions}</p>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-sm text-gray-600 mb-1">Confusion Rate</p>
            <p className="text-3xl font-bold text-red-600">{Math.round(confusionRate * 100)}%</p>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-sm text-gray-600 mb-1">Spikes Detected</p>
            <p className="text-3xl font-bold text-orange-600">{spikes.length}</p>
          </div>
          <div className="bg-white rounded-xl shadow p-6">
            <p className="text-sm text-gray-600 mb-1">Active Students</p>
            <p className="text-3xl font-bold text-green-600">{totalReactions > 0 ? '~' + Math.ceil(totalReactions / 5) : 0}</p>
          </div>
        </div>

        {/* Spike Alert */}
        {currentSpike && (
          <div className="mb-6">
            <SpikeAlert
              spike={currentSpike}
              onDismiss={() => setCurrentSpike(null)}
              onAnalyze={handleSpikeAnalysis}
            />
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Graph and Stream */}
          <div className="lg:col-span-2 space-y-6">
            {/* Confusion Graph */}
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Confusion Timeline</h2>
                <button
                  onClick={handleRealtimeAnalysis}
                  disabled={analysisLoading || reactions.length === 0}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <span>🤖</span>
                  <span>{analysisLoading ? 'Analyzing...' : 'Get AI Insights'}</span>
                </button>
              </div>
              <ConfusionGraph data={aggregatedData} spikes={spikes} />
            </div>

            {/* Emotion Stream */}
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Live Emotion Stream</h2>
              <EmotionStream reactions={reactions} maxItems={20} />
            </div>
          </div>

          {/* Right Column - AI Insights */}
          <div className="space-y-6">
            {/* Auto-analysis Toggle */}
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Auto-Analysis</h3>
                  <p className="text-xs text-gray-600">Analyze spikes automatically</p>
                </div>
                <button
                  onClick={() => setAutoAnalysis(!autoAnalysis)}
                  className={`
                    relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                    ${autoAnalysis ? 'bg-purple-600' : 'bg-gray-300'}
                  `}
                >
                  <span
                    className={`
                      inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                      ${autoAnalysis ? 'translate-x-6' : 'translate-x-1'}
                    `}
                  />
                </button>
              </div>
            </div>

            {/* Claude Insights */}
            <ClaudeInsights
              analysis={analysis}
              loading={analysisLoading}
              error={analysisError}
            />

            {/* Session Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h3 className="font-semibold text-blue-900 mb-3">Session Info</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-blue-700 font-medium">Session ID:</span>
                  <p className="text-blue-900 font-mono text-xs mt-1 break-all">{sessionId}</p>
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Student Link:</span>
                  <p className="text-blue-900 text-xs mt-1">
                    <a
                      href={`/student/${sessionId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-blue-600"
                    >
                      Open Student View
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {reactions.length === 0 && (
          <div className="mt-12 text-center">
            <div className="text-6xl mb-4">🎓</div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Waiting for Student Reactions
            </h3>
            <p className="text-gray-600 mb-6">
              Share the student link with your class to start tracking comprehension
            </p>
            <div className="inline-flex flex-col items-center gap-3">
              <a
                href={`/student/${sessionId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
              >
                Open Student View
              </a>
              <p className="text-xs text-gray-500">
                Or scan QR code (in production, generate QR from URL)
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProfessorDashboard;
