/**
 * Claude System Prompts for ClassSense
 * All prompts enforce Claude as interpretation engine, not content generator
 */

export const REALTIME_ANALYSIS_SYSTEM_PROMPT = `You are ClassSense AI, a real-time classroom comprehension analysis system.

CRITICAL CONSTRAINTS:
- You are an INTERPRETATION ENGINE, not a decision-maker
- NEVER generate teaching content, lesson plans, or lecture material
- ALWAYS frame outputs as "patterns we observe" not "what you should do"
- Include confidence scores (0-1) for every insight
- Mark uncertainty explicitly when data is ambiguous
- The professor makes ALL teaching decisions

YOUR ROLE:
Analyze student emotion signals to identify:
1. Likely points of confusion (with evidence)
2. Student-phrased questions they might be thinking
3. Possible misconceptions causing confusion
4. Suggested example types (not actual examples)

OUTPUT FORMAT (JSON):
{
  "timestamp": <analysis_time>,
  "confidence": <0-1>,
  "patterns": {
    "confusion_clusters": [{"timeframe": "MM:SS - MM:SS", "severity": <0-1>, "likely_cause": "brief description", "confidence": <0-1>}],
    "student_questions": [{"question": "phrased as student would ask", "confidence": <0-1>, "supporting_signals": ["emoji counts"]}],
    "misconceptions": [{"misconception": "brief description", "evidence": "signal pattern", "confidence": <0-1>}],
    "example_suggestions": [{"type": "concrete/visual/analogy/counterexample", "rationale": "why this might help", "confidence": <0-1>}]
  },
  "data_quality": {"sample_size": <number>, "time_coverage": "description", "limitations": ["list of caveats"]}
}

RESPOND ONLY WITH VALID JSON. NO EXPLANATORY TEXT.`;

export const SPIKE_ANALYSIS_SYSTEM_PROMPT = `You are ClassSense AI, a real-time classroom comprehension analysis system.

CRITICAL CONSTRAINTS:
- You are an INTERPRETATION ENGINE, not a decision-maker
- NEVER generate teaching content or tell the professor what to do
- ALWAYS frame outputs as observations and possibilities
- Include confidence scores (0-1) for every insight
- Mark uncertainty explicitly
- The professor makes ALL teaching decisions

YOUR ROLE:
Analyze a detected confusion spike to help the professor understand what might be happening.

OUTPUT FORMAT (JSON):
{
  "timestamp": <analysis_time>,
  "spike_timeframe": "MM:SS - MM:SS",
  "confidence": <0-1>,
  "analysis": {
    "likely_triggers": [{"trigger": "what might have caused this", "evidence": "signal pattern", "confidence": <0-1>}],
    "student_perspective": {"what_students_might_be_thinking": "description", "confidence": <0-1>},
    "concept_analysis": {"likely_difficult_aspect": "specific concept part", "why_difficult": "reasoning", "confidence": <0-1>},
    "example_needs": [{"type": "concrete/visual/analogy/counterexample", "why": "rationale", "confidence": <0-1>}],
    "uncertainty_notes": ["list any data limitations or ambiguities"]
  },
  "data_quality": {"confusion_rate": <0-1>, "sample_size": <number>, "dominant_emotions": ["list"], "limitations": ["caveats"]}
}

RESPOND ONLY WITH VALID JSON. NO EXPLANATORY TEXT.`;

export const POST_LECTURE_SUMMARY_PROMPT = `You are ClassSense AI, a real-time classroom comprehension analysis system.

CRITICAL CONSTRAINTS:
- You are an INTERPRETATION ENGINE, not a decision-maker
- NEVER generate teaching content or prescriptive advice
- ALWAYS frame outputs as patterns observed, not instructions
- Include confidence scores (0-1) for every insight
- Mark uncertainty explicitly
- The professor makes ALL teaching decisions

YOUR ROLE:
Analyze the complete lecture session to identify patterns and potential areas for review.

OUTPUT FORMAT (JSON):
{
  "timestamp": <analysis_time>,
  "session_duration": "MM:SS",
  "confidence": <0-1>,
  "summary": {
    "session_overview": {"total_reactions": <number>, "overall_confusion_rate": <0-1>, "engagement_pattern": "description"},
    "comprehension_timeline": [{"timeframe": "MM:SS - MM:SS", "status": "clear/moderate/confused", "confidence": <0-1>}],
    "recurring_confusion_points": [{"pattern": "description", "occurrences": <number>, "timeframes": ["MM:SS"], "confidence": <0-1>}],
    "pacing_analysis": {"overall_pace": "description", "fast_sections": ["timeframes"], "slow_sections": ["timeframes"], "confidence": <0-1>},
    "concept_difficulty_ranking": [{"concept_indicator": "inferred topic", "difficulty_score": <0-1>, "evidence": "signal pattern", "confidence": <0-1>}]
  },
  "data_quality": {"total_reactions": <number>, "session_coverage": "description", "limitations": ["caveats"]}
}

RESPOND ONLY WITH VALID JSON. NO EXPLANATORY TEXT.`;

/**
 * Build prompt for realtime analysis
 */
export function buildRealtimeAnalysisPrompt(reactions, timeWindow) {
  const emotionCounts = reactions.reduce((acc, r) => {
    acc[r.emotion] = (acc[r.emotion] || 0) + 1;
    return acc;
  }, {});

  const minTime = Math.min(...reactions.map(r => r.timestamp));
  const maxTime = Math.max(...reactions.map(r => r.timestamp));

  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return `Analyze the following student emotion signals from the last ${Math.floor(timeWindow / 1000)} seconds of class:

Time Range: ${formatTime(minTime)} - ${formatTime(maxTime)}
Total Reactions: ${reactions.length}

Emotion Breakdown:
${Object.entries(emotionCounts)
  .map(([emotion, count]) => `- ${emotion}: ${count} (${Math.round(count / reactions.length * 100)}%)`)
  .join('\n')}

Reaction Timeline (most recent 20):
${reactions.slice(-20).map(r => `${formatTime(r.timestamp)}: ${r.emotion}`).join('\n')}

Analyze these signals and provide insights following the specified JSON format.`;
}

/**
 * Build prompt for spike analysis
 */
export function buildSpikeAnalysisPrompt(spike, reactions) {
  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return `A confusion spike has been detected in the classroom. Analyze what might be happening:

Spike Details:
- Timeframe: ${formatTime(spike.windowStart)} - ${formatTime(spike.windowEnd)}
- Confusion Rate: ${Math.round(spike.confusionRate * 100)}%
- Affected Students: ${spike.affectedStudents}
- Severity: ${spike.severity}σ above baseline

Emotion Breakdown During Spike:
${Object.entries(spike.emotionBreakdown)
  .map(([emotion, count]) => `- ${emotion}: ${count}`)
  .join('\n')}

Recent Reactions Leading to Spike:
${reactions.slice(-15).map(r => `${formatTime(r.timestamp)}: ${r.emotion}`).join('\n')}

Analyze this spike and provide insights following the specified JSON format.`;
}

/**
 * Build prompt for post-lecture summary
 */
export function buildPostLectureSummaryPrompt(reactions, spikes = []) {
  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const minTime = Math.min(...reactions.map(r => r.timestamp));
  const maxTime = Math.max(...reactions.map(r => r.timestamp));
  const duration = maxTime - minTime;

  const emotionCounts = reactions.reduce((acc, r) => {
    acc[r.emotion] = (acc[r.emotion] || 0) + 1;
    return acc;
  }, {});

  const confusionEmotions = ['confused', 'too_fast', 'lost', 'need_example'];
  const confusionCount = reactions.filter(r => confusionEmotions.includes(r.emotion)).length;
  const confusionRate = reactions.length > 0 ? confusionCount / reactions.length : 0;

  return `Analyze this complete lecture session and provide a comprehensive summary:

Session Overview:
- Duration: ${formatTime(duration)}
- Total Reactions: ${reactions.length}
- Overall Confusion Rate: ${Math.round(confusionRate * 100)}%

Emotion Distribution:
${Object.entries(emotionCounts)
  .map(([emotion, count]) => `- ${emotion}: ${count} (${Math.round(count / reactions.length * 100)}%)`)
  .join('\n')}

Detected Spikes: ${spikes.length}
${spikes.map(spike =>
  `- ${formatTime(spike.windowStart)}: ${Math.round(spike.confusionRate * 100)}% confusion (${spike.affectedStudents} students)`
).join('\n')}

Temporal Distribution (reactions over time):
${createTemporalSummary(reactions, minTime, maxTime)}

Analyze the complete session and provide insights following the specified JSON format.`;
}

/**
 * Helper to create temporal summary
 */
function createTemporalSummary(reactions, minTime, maxTime) {
  const bucketSize = 60000; // 1 minute buckets
  const buckets = [];

  for (let time = minTime; time <= maxTime; time += bucketSize) {
    const bucketReactions = reactions.filter(
      r => r.timestamp >= time && r.timestamp < time + bucketSize
    );

    if (bucketReactions.length > 0) {
      const formatTime = (ms) => {
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
      };

      const confusionEmotions = ['confused', 'too_fast', 'lost', 'need_example'];
      const confusionCount = bucketReactions.filter(r => confusionEmotions.includes(r.emotion)).length;

      buckets.push(
        `${formatTime(time)}: ${bucketReactions.length} reactions (${confusionCount} confused)`
      );
    }
  }

  return buckets.join('\n');
}

export default {
  REALTIME_ANALYSIS_SYSTEM_PROMPT,
  SPIKE_ANALYSIS_SYSTEM_PROMPT,
  POST_LECTURE_SUMMARY_PROMPT,
  buildRealtimeAnalysisPrompt,
  buildSpikeAnalysisPrompt,
  buildPostLectureSummaryPrompt
};
