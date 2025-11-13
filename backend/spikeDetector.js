/**
 * SpikeDetector - Identifies confusion spikes in real-time classroom reactions
 * Uses sliding window algorithm with statistical threshold detection
 */

export class SpikeDetector {
  constructor(config = {}) {
    this.windowSize = config.windowSize || 30000; // 30 seconds
    this.slideStep = config.slideStep || 15000; // 15 seconds
    this.baselineWindows = config.baselineWindows || 5; // Previous 5 windows for baseline
    this.stdDevThreshold = config.stdDevThreshold || 2.0; // 2 standard deviations
    this.minEvents = config.minEvents || 3; // Minimum 3 events to trigger spike
    this.confusionEmotions = ['confused', 'too_fast', 'lost', 'need_example'];
  }

  /**
   * Create sliding windows from reactions
   * @param {Array} reactions - Array of reaction objects with timestamp
   * @returns {Array} Array of window objects
   */
  createSlidingWindows(reactions) {
    if (!reactions || reactions.length === 0) {
      return [];
    }

    const minTime = Math.min(...reactions.map(r => r.timestamp));
    const maxTime = Math.max(...reactions.map(r => r.timestamp));

    const windows = [];

    for (let start = minTime; start <= maxTime; start += this.slideStep) {
      const end = start + this.windowSize;
      const windowReactions = reactions.filter(
        r => r.timestamp >= start && r.timestamp < end
      );

      if (windowReactions.length === 0) continue;

      const confusionCount = windowReactions.filter(
        r => this.confusionEmotions.includes(r.emotion)
      ).length;

      const totalCount = windowReactions.length;
      const confusionRate = totalCount > 0 ? confusionCount / totalCount : 0;

      // Break down emotions
      const emotionBreakdown = this.confusionEmotions.reduce((acc, emotion) => {
        acc[emotion] = windowReactions.filter(r => r.emotion === emotion).length;
        return acc;
      }, {});

      windows.push({
        windowStart: start,
        windowEnd: end,
        totalReactions: totalCount,
        confusionCount,
        confusionRate,
        emotionBreakdown,
        reactions: windowReactions
      });
    }

    return windows;
  }

  /**
   * Calculate mean of an array
   */
  calculateMean(values) {
    if (values.length === 0) return 0;
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  /**
   * Calculate standard deviation of an array
   */
  calculateStdDev(values, mean) {
    if (values.length === 0) return 0;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  /**
   * Detect spikes in confusion rates across windows
   * @param {Array} reactions - Array of reaction objects
   * @returns {Array} Array of detected spikes
   */
  detectSpikes(reactions) {
    const windows = this.createSlidingWindows(reactions);

    if (windows.length <= this.baselineWindows) {
      // Not enough data for baseline comparison
      return [];
    }

    const spikes = [];

    // Analyze each window after we have enough baseline data
    for (let i = this.baselineWindows; i < windows.length; i++) {
      const currentWindow = windows[i];

      // Skip if not enough events in current window
      if (currentWindow.confusionCount < this.minEvents) {
        continue;
      }

      // Calculate baseline from previous windows
      const baselineWindows = windows.slice(
        Math.max(0, i - this.baselineWindows),
        i
      );

      const baselineRates = baselineWindows.map(w => w.confusionRate);
      const baselineMean = this.calculateMean(baselineRates);
      const baselineStdDev = this.calculateStdDev(baselineRates, baselineMean);

      // Threshold for spike detection
      const threshold = baselineMean + (this.stdDevThreshold * baselineStdDev);

      // Detect spike
      if (currentWindow.confusionRate > threshold) {
        // Calculate severity (how many std devs above baseline)
        const severity = baselineStdDev > 0
          ? (currentWindow.confusionRate - baselineMean) / baselineStdDev
          : currentWindow.confusionRate - baselineMean;

        // Count affected students (unique reactions in window)
        const affectedStudents = currentWindow.totalReactions;

        spikes.push({
          timestamp: currentWindow.windowStart,
          windowStart: currentWindow.windowStart,
          windowEnd: currentWindow.windowEnd,
          confusionRate: currentWindow.confusionRate,
          confusionCount: currentWindow.confusionCount,
          totalReactions: currentWindow.totalReactions,
          baselineMean,
          stdDeviation: baselineStdDev,
          threshold,
          severity: Math.round(severity * 100) / 100,
          affectedStudents,
          emotionBreakdown: currentWindow.emotionBreakdown,
          reactions: currentWindow.reactions
        });
      }
    }

    // Deduplicate overlapping spikes
    return this.deduplicateSpikes(spikes);
  }

  /**
   * Deduplicate overlapping spikes, keeping the most severe
   * @param {Array} spikes - Array of spike objects
   * @returns {Array} Deduplicated spikes
   */
  deduplicateSpikes(spikes) {
    if (spikes.length === 0) return [];

    const deduplicated = [];
    let currentSpike = spikes[0];

    for (let i = 1; i < spikes.length; i++) {
      const nextSpike = spikes[i];

      // Check if spikes overlap (within one window)
      if (nextSpike.windowStart < currentSpike.windowEnd) {
        // Keep the more severe spike
        if (nextSpike.severity > currentSpike.severity) {
          currentSpike = nextSpike;
        }
      } else {
        // No overlap, save current and move to next
        deduplicated.push(currentSpike);
        currentSpike = nextSpike;
      }
    }

    // Don't forget the last spike
    deduplicated.push(currentSpike);

    return deduplicated;
  }

  /**
   * Format timestamp for display
   */
  formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  /**
   * Get human-readable spike summary
   */
  getSpikeSummary(spike) {
    const startTime = this.formatTimestamp(spike.windowStart);
    const endTime = this.formatTimestamp(spike.windowEnd);
    const confusionPercent = Math.round(spike.confusionRate * 100);

    const dominantEmotion = Object.entries(spike.emotionBreakdown)
      .sort((a, b) => b[1] - a[1])[0];

    return {
      timeframe: `${startTime} - ${endTime}`,
      confusionPercent,
      severity: spike.severity,
      affectedStudents: spike.affectedStudents,
      dominantEmotion: dominantEmotion[0],
      dominantEmotionCount: dominantEmotion[1]
    };
  }

  /**
   * Analyze spike patterns to identify likely causes
   */
  analyzeSpikePattern(spike) {
    const { emotionBreakdown } = spike;
    const total = Object.values(emotionBreakdown).reduce((sum, count) => sum + count, 0);

    const patterns = [];

    // Analyze dominant emotions
    if (emotionBreakdown.confused / total > 0.5) {
      patterns.push({
        type: 'conceptual_confusion',
        confidence: emotionBreakdown.confused / total,
        description: 'Students are confused about the concept itself'
      });
    }

    if (emotionBreakdown.too_fast / total > 0.4) {
      patterns.push({
        type: 'pacing_issue',
        confidence: emotionBreakdown.too_fast / total,
        description: 'Material is being presented too quickly'
      });
    }

    if (emotionBreakdown.lost / total > 0.3) {
      patterns.push({
        type: 'thread_lost',
        confidence: emotionBreakdown.lost / total,
        description: 'Students have lost the overall thread of the lecture'
      });
    }

    if (emotionBreakdown.need_example / total > 0.3) {
      patterns.push({
        type: 'needs_concrete_example',
        confidence: emotionBreakdown.need_example / total,
        description: 'Abstract concepts need concrete examples'
      });
    }

    // Sort by confidence
    patterns.sort((a, b) => b.confidence - a.confidence);

    return patterns;
  }
}

export default SpikeDetector;
