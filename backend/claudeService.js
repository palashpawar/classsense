import Anthropic from '@anthropic-ai/sdk';
import crypto from 'crypto';
import {
  REALTIME_ANALYSIS_SYSTEM_PROMPT,
  SPIKE_ANALYSIS_SYSTEM_PROMPT,
  POST_LECTURE_SUMMARY_PROMPT,
  buildRealtimeAnalysisPrompt,
  buildSpikeAnalysisPrompt,
  buildPostLectureSummaryPrompt
} from './prompts.js';
import {
  insertAnalysisCache,
  getAnalysisCache
} from './db.js';

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

const MODEL = 'claude-sonnet-4-20250514';
const MAX_TOKENS = 4096;
const CACHE_TTL = 300000; // 5 minutes

/**
 * Generate hash for cache key
 */
function generateHash(data) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(data))
    .digest('hex');
}

/**
 * Call Claude API with caching
 */
async function callClaude(systemPrompt, userPrompt, sessionId, analysisType) {
  // Generate cache key
  const inputHash = generateHash({ systemPrompt, userPrompt });

  // Check cache
  try {
    const cached = getAnalysisCache.get(sessionId, analysisType, inputHash);
    if (cached) {
      console.log(`✅ Cache hit for ${analysisType}`);
      return JSON.parse(cached.result);
    }
  } catch (error) {
    console.log('Cache lookup failed:', error.message);
  }

  console.log(`🤖 Calling Claude for ${analysisType}...`);

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userPrompt
        }
      ]
    });

    const content = response.content[0].text;

    // Parse JSON response
    let result;
    try {
      result = JSON.parse(content);
    } catch (parseError) {
      console.error('Failed to parse Claude response:', content);
      throw new Error('Claude returned invalid JSON');
    }

    // Cache the result
    try {
      insertAnalysisCache.run(
        sessionId,
        analysisType,
        inputHash,
        JSON.stringify(result)
      );
    } catch (cacheError) {
      console.error('Failed to cache result:', cacheError.message);
    }

    return result;
  } catch (error) {
    console.error('Claude API error:', error.message);
    throw error;
  }
}

/**
 * Realtime Analysis - Analyze recent classroom reactions
 * @param {string} sessionId - Session identifier
 * @param {Array} reactions - Array of recent reactions
 * @param {number} timeWindow - Time window in milliseconds
 * @returns {Promise<Object>} Analysis results
 */
export async function realtimeAnalysis(sessionId, reactions, timeWindow = 60000) {
  if (!reactions || reactions.length === 0) {
    return {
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
        time_coverage: 'No data available',
        limitations: ['Insufficient data for analysis']
      }
    };
  }

  const userPrompt = buildRealtimeAnalysisPrompt(reactions, timeWindow);

  try {
    const result = await callClaude(
      REALTIME_ANALYSIS_SYSTEM_PROMPT,
      userPrompt,
      sessionId,
      'realtime'
    );

    // Add timestamp if not present
    if (!result.timestamp) {
      result.timestamp = Date.now();
    }

    return result;
  } catch (error) {
    console.error('Realtime analysis failed:', error);

    // Return fallback response
    return {
      timestamp: Date.now(),
      confidence: 0,
      patterns: {
        confusion_clusters: [],
        student_questions: [],
        misconceptions: [],
        example_suggestions: []
      },
      data_quality: {
        sample_size: reactions.length,
        time_coverage: `${Math.floor(timeWindow / 1000)}s window`,
        limitations: [`Analysis failed: ${error.message}`]
      },
      error: error.message
    };
  }
}

/**
 * Spike Insights - Analyze a detected confusion spike
 * @param {string} sessionId - Session identifier
 * @param {Object} spike - Spike detection data
 * @param {Array} reactions - Context reactions around the spike
 * @returns {Promise<Object>} Spike analysis results
 */
export async function spikeInsights(sessionId, spike, reactions) {
  if (!spike || !reactions || reactions.length === 0) {
    return {
      timestamp: Date.now(),
      spike_timeframe: 'Unknown',
      confidence: 0,
      analysis: {
        likely_triggers: [],
        student_perspective: { what_students_might_be_thinking: 'Insufficient data', confidence: 0 },
        concept_analysis: { likely_difficult_aspect: 'Unknown', why_difficult: 'Insufficient data', confidence: 0 },
        example_needs: [],
        uncertainty_notes: ['Insufficient data for spike analysis']
      },
      data_quality: {
        confusion_rate: 0,
        sample_size: 0,
        dominant_emotions: [],
        limitations: ['No spike data provided']
      }
    };
  }

  const userPrompt = buildSpikeAnalysisPrompt(spike, reactions);

  try {
    const result = await callClaude(
      SPIKE_ANALYSIS_SYSTEM_PROMPT,
      userPrompt,
      sessionId,
      'spike'
    );

    // Add timestamp if not present
    if (!result.timestamp) {
      result.timestamp = Date.now();
    }

    return result;
  } catch (error) {
    console.error('Spike analysis failed:', error);

    // Return fallback response
    return {
      timestamp: Date.now(),
      spike_timeframe: `${spike.windowStart}-${spike.windowEnd}`,
      confidence: 0,
      analysis: {
        likely_triggers: [],
        student_perspective: { what_students_might_be_thinking: 'Analysis failed', confidence: 0 },
        concept_analysis: { likely_difficult_aspect: 'Unknown', why_difficult: 'Analysis failed', confidence: 0 },
        example_needs: [],
        uncertainty_notes: [`Analysis failed: ${error.message}`]
      },
      data_quality: {
        confusion_rate: spike.confusionRate || 0,
        sample_size: reactions.length,
        dominant_emotions: Object.keys(spike.emotionBreakdown || {}),
        limitations: [`Analysis failed: ${error.message}`]
      },
      error: error.message
    };
  }
}

/**
 * Post-Lecture Summary - Comprehensive session analysis
 * @param {string} sessionId - Session identifier
 * @param {Array} reactions - All reactions from the session
 * @param {Array} spikes - Detected spikes during the session
 * @returns {Promise<Object>} Summary analysis results
 */
export async function postLectureSummary(sessionId, reactions, spikes = []) {
  if (!reactions || reactions.length === 0) {
    return {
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
    };
  }

  const userPrompt = buildPostLectureSummaryPrompt(reactions, spikes);

  try {
    const result = await callClaude(
      POST_LECTURE_SUMMARY_PROMPT,
      userPrompt,
      sessionId,
      'summary'
    );

    // Add timestamp if not present
    if (!result.timestamp) {
      result.timestamp = Date.now();
    }

    return result;
  } catch (error) {
    console.error('Post-lecture summary failed:', error);

    // Return fallback response
    const minTime = Math.min(...reactions.map(r => r.timestamp));
    const maxTime = Math.max(...reactions.map(r => r.timestamp));
    const duration = maxTime - minTime;

    return {
      timestamp: Date.now(),
      session_duration: `${Math.floor(duration / 60000)}:${Math.floor((duration % 60000) / 1000).toString().padStart(2, '0')}`,
      confidence: 0,
      summary: {
        session_overview: { total_reactions: reactions.length, overall_confusion_rate: 0, engagement_pattern: 'Analysis failed' },
        comprehension_timeline: [],
        recurring_confusion_points: [],
        pacing_analysis: { overall_pace: 'Unknown', fast_sections: [], slow_sections: [], confidence: 0 },
        concept_difficulty_ranking: []
      },
      data_quality: {
        total_reactions: reactions.length,
        session_coverage: `${Math.floor(duration / 60000)} minutes`,
        limitations: [`Analysis failed: ${error.message}`]
      },
      error: error.message
    };
  }
}

export default {
  realtimeAnalysis,
  spikeInsights,
  postLectureSummary
};
