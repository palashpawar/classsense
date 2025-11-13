/**
 * API Service - REST and WebSocket client for ClassSense
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';

// ============================================================================
// REST API Functions
// ============================================================================

/**
 * Submit a reaction
 */
export async function submitReaction(sessionId, emotion) {
  const response = await fetch(`${API_BASE_URL}/reactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timestamp: Date.now(),
      emotion,
      sessionId
    })
  });

  if (!response.ok) {
    throw new Error(`Failed to submit reaction: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get all reactions for a session
 */
export async function getReactions(sessionId) {
  const response = await fetch(`${API_BASE_URL}/reactions/${sessionId}`);

  if (!response.ok) {
    throw new Error(`Failed to get reactions: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get aggregated data for a session
 */
export async function getAggregatedData(sessionId, timeWindow = 30000) {
  const response = await fetch(
    `${API_BASE_URL}/aggregate/${sessionId}?window=${timeWindow}`
  );

  if (!response.ok) {
    throw new Error(`Failed to get aggregated data: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Detect confusion spikes
 */
export async function detectSpikes(sessionId) {
  const response = await fetch(`${API_BASE_URL}/detect-spikes/${sessionId}`, {
    method: 'POST'
  });

  if (!response.ok) {
    throw new Error(`Failed to detect spikes: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Request realtime analysis
 */
export async function requestRealtimeAnalysis(sessionId, timeWindow = 60000) {
  const response = await fetch(`${API_BASE_URL}/analyze/realtime/${sessionId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timeWindow })
  });

  if (!response.ok) {
    throw new Error(`Failed to get realtime analysis: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Request spike analysis
 */
export async function requestSpikeAnalysis(sessionId, spike) {
  const response = await fetch(`${API_BASE_URL}/analyze/spike/${sessionId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ spike })
  });

  if (!response.ok) {
    throw new Error(`Failed to get spike analysis: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Request post-lecture summary
 */
export async function requestPostLectureSummary(sessionId) {
  const response = await fetch(`${API_BASE_URL}/analyze/summary/${sessionId}`, {
    method: 'POST'
  });

  if (!response.ok) {
    throw new Error(`Failed to get summary: ${response.statusText}`);
  }

  return response.json();
}

// ============================================================================
// WebSocket Client
// ============================================================================

export class WebSocketClient {
  constructor(sessionId, callbacks = {}) {
    this.sessionId = sessionId;
    this.callbacks = callbacks;
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.isIntentionallyClosed = false;
  }

  /**
   * Connect to WebSocket server
   */
  connect() {
    try {
      this.isIntentionallyClosed = false;
      this.ws = new WebSocket(`${WS_BASE_URL}?session=${this.sessionId}`);

      this.ws.onopen = () => {
        console.log('✅ WebSocket connected');
        this.reconnectAttempts = 0;

        if (this.callbacks.onConnect) {
          this.callbacks.onConnect();
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.ws.onclose = (event) => {
        console.log('👋 WebSocket disconnected');

        if (this.callbacks.onDisconnect) {
          this.callbacks.onDisconnect();
        }

        // Attempt to reconnect if not intentionally closed
        if (!this.isIntentionallyClosed && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

          console.log(`🔄 Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

          setTimeout(() => {
            this.connect();
          }, delay);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);

        if (this.callbacks.onError) {
          this.callbacks.onError(error);
        }
      };
    } catch (error) {
      console.error('Error creating WebSocket:', error);
    }
  }

  /**
   * Handle incoming WebSocket messages
   */
  handleMessage(message) {
    const { type, data } = message;

    switch (type) {
      case 'CONNECTED':
        console.log('Connected to session:', data.sessionId);
        break;

      case 'NEW_REACTION':
        if (this.callbacks.onNewReaction) {
          this.callbacks.onNewReaction(data);
        }
        break;

      case 'REALTIME_ANALYSIS':
        if (this.callbacks.onRealtimeAnalysis) {
          this.callbacks.onRealtimeAnalysis(data);
        }
        break;

      case 'SPIKE_ANALYSIS':
        if (this.callbacks.onSpikeAnalysis) {
          this.callbacks.onSpikeAnalysis(data);
        }
        break;

      case 'NEW_TOPIC':
        if (this.callbacks.onNewTopic) {
          this.callbacks.onNewTopic(data);
        }
        break;

      case 'PONG':
        // Heartbeat response
        break;

      default:
        console.log('Unknown message type:', type);
    }
  }

  /**
   * Send message to server
   */
  send(type, data = {}) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, data }));
    } else {
      console.warn('WebSocket not connected, cannot send message');
    }
  }

  /**
   * Send ping to keep connection alive
   */
  ping() {
    this.send('PING');
  }

  /**
   * Request current state
   */
  requestState() {
    this.send('REQUEST_STATE');
  }

  /**
   * Close connection
   */
  close() {
    this.isIntentionallyClosed = true;

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * Check if connected
   */
  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

export default {
  submitReaction,
  getReactions,
  getAggregatedData,
  detectSpikes,
  requestRealtimeAnalysis,
  requestSpikeAnalysis,
  requestPostLectureSummary,
  WebSocketClient
};
