import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, 'classsense.db'));

// Enable WAL mode for better concurrent access
db.pragma('journal_mode = WAL');

// Initialize database schema
function initializeDatabase() {
  // Reactions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL,
      emotion TEXT NOT NULL,
      topic_segment TEXT,
      session_id TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Topic segments table
  db.exec(`
    CREATE TABLE IF NOT EXISTS topic_segments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      title TEXT NOT NULL,
      start_time INTEGER NOT NULL,
      end_time INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Analysis cache table
  db.exec(`
    CREATE TABLE IF NOT EXISTS analysis_cache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      analysis_type TEXT NOT NULL,
      input_hash TEXT NOT NULL,
      result TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_reactions_session
    ON reactions(session_id, timestamp)
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_cache_lookup
    ON analysis_cache(session_id, analysis_type, input_hash)
  `);

  console.log('✅ Database initialized successfully');
}

// Initialize database immediately
initializeDatabase();

// Reaction queries
export const insertReaction = db.prepare(`
  INSERT INTO reactions (timestamp, emotion, topic_segment, session_id)
  VALUES (?, ?, ?, ?)
`);

export const getReactionsBySession = db.prepare(`
  SELECT * FROM reactions
  WHERE session_id = ?
  ORDER BY timestamp ASC
`);

export const getReactionsByTimeRange = db.prepare(`
  SELECT * FROM reactions
  WHERE session_id = ? AND timestamp >= ? AND timestamp <= ?
  ORDER BY timestamp ASC
`);

export const getRecentReactions = db.prepare(`
  SELECT * FROM reactions
  WHERE session_id = ? AND timestamp >= ?
  ORDER BY timestamp DESC
  LIMIT 100
`);

export const countReactionsBySession = db.prepare(`
  SELECT COUNT(*) as count FROM reactions WHERE session_id = ?
`);

// Topic segment queries
export const insertTopicSegment = db.prepare(`
  INSERT INTO topic_segments (session_id, title, start_time, end_time)
  VALUES (?, ?, ?, ?)
`);

export const getTopicSegmentsBySession = db.prepare(`
  SELECT * FROM topic_segments
  WHERE session_id = ?
  ORDER BY start_time ASC
`);

export const getCurrentTopicSegment = db.prepare(`
  SELECT * FROM topic_segments
  WHERE session_id = ? AND end_time IS NULL
  ORDER BY start_time DESC
  LIMIT 1
`);

export const closeTopicSegment = db.prepare(`
  UPDATE topic_segments
  SET end_time = ?
  WHERE id = ?
`);

// Analysis cache queries
export const insertAnalysisCache = db.prepare(`
  INSERT INTO analysis_cache (session_id, analysis_type, input_hash, result)
  VALUES (?, ?, ?, ?)
`);

export const getAnalysisCache = db.prepare(`
  SELECT * FROM analysis_cache
  WHERE session_id = ? AND analysis_type = ? AND input_hash = ?
  AND created_at >= datetime('now', '-5 minutes')
  ORDER BY created_at DESC
  LIMIT 1
`);

export const cleanOldCache = db.prepare(`
  DELETE FROM analysis_cache
  WHERE created_at < datetime('now', '-1 hour')
`);

// Aggregation queries
export function getAggregatedData(sessionId, timeWindow = 30000) {
  const reactions = getReactionsBySession.all(sessionId);

  if (reactions.length === 0) {
    return [];
  }

  const minTime = Math.min(...reactions.map(r => r.timestamp));
  const maxTime = Math.max(...reactions.map(r => r.timestamp));

  const aggregated = [];

  for (let time = minTime; time <= maxTime; time += timeWindow) {
    const windowEnd = time + timeWindow;
    const windowReactions = reactions.filter(
      r => r.timestamp >= time && r.timestamp < windowEnd
    );

    if (windowReactions.length === 0) continue;

    const emotionCounts = {
      'got_it': 0,
      'confused': 0,
      'too_fast': 0,
      'too_slow': 0,
      'lost': 0,
      'need_example': 0
    };

    windowReactions.forEach(r => {
      if (emotionCounts.hasOwnProperty(r.emotion)) {
        emotionCounts[r.emotion]++;
      }
    });

    const totalCount = windowReactions.length;
    const confusionCount = emotionCounts.confused + emotionCounts.too_fast +
                          emotionCounts.lost + emotionCounts.need_example;

    aggregated.push({
      timestamp: time,
      windowEnd,
      totalReactions: totalCount,
      emotions: emotionCounts,
      confusionRate: totalCount > 0 ? confusionCount / totalCount : 0
    });
  }

  return aggregated;
}

// Utility functions
export function deleteSessionData(sessionId) {
  const deleteReactions = db.prepare('DELETE FROM reactions WHERE session_id = ?');
  const deleteTopics = db.prepare('DELETE FROM topic_segments WHERE session_id = ?');
  const deleteCache = db.prepare('DELETE FROM analysis_cache WHERE session_id = ?');

  const transaction = db.transaction(() => {
    deleteReactions.run(sessionId);
    deleteTopics.run(sessionId);
    deleteCache.run(sessionId);
  });

  transaction();
}

export function getAllSessions() {
  const stmt = db.prepare(`
    SELECT DISTINCT session_id,
           MIN(created_at) as first_reaction,
           MAX(created_at) as last_reaction,
           COUNT(*) as reaction_count
    FROM reactions
    GROUP BY session_id
    ORDER BY last_reaction DESC
  `);

  return stmt.all();
}

// Initialize on import
initializeDatabase();

// Cleanup old cache periodically
setInterval(() => {
  try {
    const result = cleanOldCache.run();
    if (result.changes > 0) {
      console.log(`🧹 Cleaned ${result.changes} old cache entries`);
    }
  } catch (error) {
    console.error('Error cleaning cache:', error);
  }
}, 300000); // Every 5 minutes

export default db;
