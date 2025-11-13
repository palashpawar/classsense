import React, { useEffect, useRef } from 'react';

/**
 * EmotionStream - Live feed of student reactions
 */
function EmotionStream({ reactions = [], maxItems = 20 }) {
  const streamRef = useRef(null);
  const prevLengthRef = useRef(reactions.length);

  // Auto-scroll to bottom when new reactions arrive
  useEffect(() => {
    if (reactions.length > prevLengthRef.current && streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
    prevLengthRef.current = reactions.length;
  }, [reactions]);

  const emotionConfig = {
    got_it: { emoji: '😊', label: 'Got it', color: 'bg-green-100 text-green-800 border-green-300' },
    confused: { emoji: '🤔', label: 'Confused', color: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
    too_fast: { emoji: '⚡', label: 'Too fast', color: 'bg-orange-100 text-orange-800 border-orange-300' },
    too_slow: { emoji: '🐌', label: 'Too slow', color: 'bg-blue-100 text-blue-800 border-blue-300' },
    lost: { emoji: '😵', label: 'Lost', color: 'bg-red-100 text-red-800 border-red-300' },
    need_example: { emoji: '🧱', label: 'Need example', color: 'bg-purple-100 text-purple-800 border-purple-300' }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  // Show only recent reactions
  const recentReactions = reactions.slice(-maxItems);

  if (reactions.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
        <div className="text-center text-gray-500">
          <div className="text-4xl mb-2">💭</div>
          <p>No reactions yet</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={streamRef}
      className="h-64 overflow-y-auto bg-gray-50 rounded-lg border border-gray-300 p-3 space-y-2"
    >
      {recentReactions.map((reaction, index) => {
        const config = emotionConfig[reaction.emotion] || emotionConfig.confused;

        return (
          <div
            key={reaction.id || index}
            className={`
              flex items-center justify-between
              p-2 rounded-lg border
              ${config.color}
              fade-in
            `}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">{config.emoji}</span>
              <span className="font-medium text-sm">{config.label}</span>
            </div>
            <span className="text-xs font-mono opacity-75">
              {formatTime(reaction.timestamp)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default EmotionStream;
