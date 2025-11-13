import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import dotenv from 'dotenv';
import {
  insertReaction,
  getReactionsBySession,
  getReactionsByTimeRange,
  getRecentReactions,
  getAggregatedData,
  getAllSessions
} from './db.js';
import { SpikeDetector } from './spikeDetector.js';
import {
  realtimeAnalysis,
  spikeInsights,
  postLectureSummary
} from './claudeService.js';

// Load environment variables
dotenv.config();

// Validate required env variables
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('❌ ANTHROPIC_API_KEY is required in .env file');
  process.exit(1);
}

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Initialize spike detector
const spikeDetector = new SpikeDetector({
  windowSize: 30000, // 30 seconds
  slideStep: 15000, // 15 seconds
  baselineWindows: 5,
  stdDevThreshold: 2.0,
  minEvents: 3
});

// WebSocket connections map: sessionId -> Set of ws clients
const sessionConnections = new Map();

/**
 * Broadcast message to all clients in a session
 */
function broadcastToSession(sessionId, message) {
  const clients = sessionConnections.get(sessionId);
  if (clients) {
    const data = JSON.stringify(message);
    clients.forEach(client => {
      if (client.readyState === 1) { // OPEN
        client.send(data);
      }
    });
    console.log(`📡 Broadcast to session ${sessionId}: ${message.type}`);
  }
}

// ============================================================================
// REST API ENDPOINTS
// ============================================================================

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    service: 'ClassSense Backend'
  });
});

/**
 * POST /api/reactions
 * Submit a new reaction
 */
app.post('/api/reactions', async (req, res) => {
  try {
    const { timestamp, emotion, sessionId, topicSegment } = req.body;

    // Validate required fields
    if (!timestamp || !emotion || !sessionId) {
      return res.status(400).json({
        error: 'Missing required fields: timestamp, emotion, sessionId'
      });
    }

    // Validate emotion type
    const validEmotions = ['got_it', 'confused', 'too_fast', 'too_slow', 'lost', 'need_example'];
    if (!validEmotions.includes(emotion)) {
      return res.status(400).json({
        error: `Invalid emotion. Must be one of: ${validEmotions.join(', ')}`
      });
    }

    // Insert reaction
    const result = insertReaction.run(
      timestamp,
      emotion,
      topicSegment || null,
      sessionId
    );

    const reaction = {
      id: result.lastInsertRowid,
      timestamp,
      emotion,
      topicSegment,
      sessionId
    };

    // Broadcast to WebSocket clients
    broadcastToSession(sessionId, {
      type: 'NEW_REACTION',
      data: reaction
    });

    res.status(201).json({
      success: true,
      reaction
    });
  } catch (error) {
    console.error('Error inserting reaction:', error);
    res.status(500).json({
      error: 'Failed to insert reaction',
      message: error.message
    });
  }
});

/**
 * GET /api/reactions/:sessionId
 * Get all reactions for a session
 */
app.get('/api/reactions/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    const reactions = getReactionsBySession.all(sessionId);

    res.json({
      success: true,
      sessionId,
      count: reactions.length,
      reactions
    });
  } catch (error) {
    console.error('Error fetching reactions:', error);
    res.status(500).json({
      error: 'Failed to fetch reactions',
      message: error.message
    });
  }
});

/**
 * GET /api/aggregate/:sessionId
 * Get aggregated data for a session
 */
app.get('/api/aggregate/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    const timeWindow = parseInt(req.query.window) || 30000;

    const aggregated = getAggregatedData(sessionId, timeWindow);

    res.json({
      success: true,
      sessionId,
      timeWindow,
      data: aggregated
    });
  } catch (error) {
    console.error('Error aggregating data:', error);
    res.status(500).json({
      error: 'Failed to aggregate data',
      message: error.message
    });
  }
});

/**
 * POST /api/detect-spikes/:sessionId
 * Detect confusion spikes in a session
 */
app.post('/api/detect-spikes/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    const reactions = getReactionsBySession.all(sessionId);

    if (reactions.length === 0) {
      return res.json({
        success: true,
        sessionId,
        spikes: []
      });
    }

    const spikes = spikeDetector.detectSpikes(reactions);

    res.json({
      success: true,
      sessionId,
      spikes
    });
  } catch (error) {
    console.error('Error detecting spikes:', error);
    res.status(500).json({
      error: 'Failed to detect spikes',
      message: error.message
    });
  }
});

/**
 * POST /api/analyze/realtime/:sessionId
 * Perform realtime analysis on recent reactions
 */
app.post('/api/analyze/realtime/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { timeWindow = 60000 } = req.body;

    // Get recent reactions within time window
    const cutoffTime = Date.now() - timeWindow;
    const reactions = getRecentReactions.all(sessionId, cutoffTime);

    if (reactions.length === 0) {
      return res.json({
        success: true,
        sessionId,
        analysis: {
          timestamp: Date.now(),
          confidence: 0,
          patterns: {
            confusion_clusters: [],
            student_questions: [],
            misconceptions: [],
            example_suggestions: []
          },
          data_quality: {
            sample_size: 0,
            time_coverage: 'No recent data',
            limitations: ['No reactions in the specified time window']
          }
        }
      });
    }

    // Perform analysis
    const analysis = await realtimeAnalysis(sessionId, reactions, timeWindow);

    // Broadcast analysis to WebSocket clients
    broadcastToSession(sessionId, {
      type: 'REALTIME_ANALYSIS',
      data: analysis
    });

    res.json({
      success: true,
      sessionId,
      analysis
    });
  } catch (error) {
    console.error('Error performing realtime analysis:', error);
    res.status(500).json({
      error: 'Failed to perform realtime analysis',
      message: error.message
    });
  }
});

/**
 * POST /api/analyze/spike/:sessionId
 * Analyze a specific spike
 */
app.post('/api/analyze/spike/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { spike } = req.body;

    if (!spike) {
      return res.status(400).json({
        error: 'Missing required field: spike'
      });
    }

    // Get reactions around the spike time
    const reactions = getReactionsByTimeRange.all(
      sessionId,
      spike.windowStart - 30000, // 30s before
      spike.windowEnd + 30000 // 30s after
    );

    // Perform spike analysis
    const analysis = await spikeInsights(sessionId, spike, reactions);

    // Broadcast analysis to WebSocket clients
    broadcastToSession(sessionId, {
      type: 'SPIKE_ANALYSIS',
      data: {
        spike,
        analysis
      }
    });

    res.json({
      success: true,
      sessionId,
      spike,
      analysis
    });
  } catch (error) {
    console.error('Error analyzing spike:', error);
    res.status(500).json({
      error: 'Failed to analyze spike',
      message: error.message
    });
  }
});

/**
 * POST /api/analyze/summary/:sessionId
 * Generate post-lecture summary
 */
app.post('/api/analyze/summary/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Get all reactions for the session
    const reactions = getReactionsBySession.all(sessionId);

    if (reactions.length === 0) {
      return res.json({
        success: true,
        sessionId,
        summary: {
          timestamp: Date.now(),
          session_duration: '0:00',
          confidence: 0,
          summary: {
            session_overview: { total_reactions: 0, overall_confusion_rate: 0, engagement_pattern: 'No data' },
            comprehension_timeline: [],
            recurring_confusion_points: [],
            pacing_analysis: { overall_pace: 'Unknown', fast_sections: [], slow_sections: [], confidence: 0 },
            concept_difficulty_ranking: []
          },
          data_quality: {
            total_reactions: 0,
            session_coverage: 'No data',
            limitations: ['No reactions recorded for this session']
          }
        }
      });
    }

    // Detect spikes for context
    const spikes = spikeDetector.detectSpikes(reactions);

    // Generate summary
    const summary = await postLectureSummary(sessionId, reactions, spikes);

    res.json({
      success: true,
      sessionId,
      summary
    });
  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({
      error: 'Failed to generate summary',
      message: error.message
    });
  }
});

/**
 * GET /api/sessions
 * Get all sessions
 */
app.get('/api/sessions', (req, res) => {
  try {
    const sessions = getAllSessions();
    res.json({
      success: true,
      sessions
    });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({
      error: 'Failed to fetch sessions',
      message: error.message
    });
  }
});

// ============================================================================
// WebSocket SERVER
// ============================================================================

// Create HTTP server
const server = createServer(app);

// Create WebSocket server
const wss = new WebSocketServer({ server });

wss.on('connection', (ws, req) => {
  // Parse session ID from query params
  const url = new URL(req.url, `http://${req.headers.host}`);
  const sessionId = url.searchParams.get('session');

  if (!sessionId) {
    console.log('❌ WebSocket connection rejected: missing session ID');
    ws.close(1008, 'Session ID required');
    return;
  }

  console.log(`✅ WebSocket connected: session ${sessionId}`);

  // Add client to session connections
  if (!sessionConnections.has(sessionId)) {
    sessionConnections.set(sessionId, new Set());
  }
  sessionConnections.get(sessionId).add(ws);

  // Send welcome message
  ws.send(JSON.stringify({
    type: 'CONNECTED',
    data: {
      sessionId,
      timestamp: Date.now()
    }
  }));

  // Handle client messages
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      console.log(`📨 Received from ${sessionId}:`, data.type);

      // Handle different message types
      switch (data.type) {
        case 'PING':
          ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
          break;

        case 'REQUEST_STATE':
          // Send current state to client
          const reactions = getReactionsBySession.all(sessionId);
          ws.send(JSON.stringify({
            type: 'STATE_UPDATE',
            data: { reactions }
          }));
          break;

        default:
          console.log('Unknown message type:', data.type);
      }
    } catch (error) {
      console.error('Error handling WebSocket message:', error);
    }
  });

  // Handle disconnection
  ws.on('close', () => {
    console.log(`👋 WebSocket disconnected: session ${sessionId}`);
    const clients = sessionConnections.get(sessionId);
    if (clients) {
      clients.delete(ws);
      if (clients.size === 0) {
        sessionConnections.delete(sessionId);
      }
    }
  });

  // Handle errors
  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

// ============================================================================
// START SERVER
// ============================================================================

server.listen(PORT, () => {
  console.log('');
  console.log('╔════════════════════════════════════════╗');
  console.log('║      ClassSense Backend Server         ║');
  console.log('╚════════════════════════════════════════╝');
  console.log('');
  console.log(`🚀 HTTP Server:      http://localhost:${PORT}`);
  console.log(`🔌 WebSocket Server: ws://localhost:${PORT}`);
  console.log('');
  console.log('📊 Endpoints:');
  console.log('   POST   /api/reactions');
  console.log('   GET    /api/reactions/:sessionId');
  console.log('   GET    /api/aggregate/:sessionId');
  console.log('   POST   /api/detect-spikes/:sessionId');
  console.log('   POST   /api/analyze/realtime/:sessionId');
  console.log('   POST   /api/analyze/spike/:sessionId');
  console.log('   POST   /api/analyze/summary/:sessionId');
  console.log('   GET    /api/sessions');
  console.log('');
  console.log('✨ Ready to track classroom comprehension!');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
