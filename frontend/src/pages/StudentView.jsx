import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import EmotionButton from '../components/EmotionButton';
import { submitReaction } from '../services/api';

/**
 * StudentView - Mobile-first interface for student feedback
 */
function StudentView() {
  const { sessionId } = useParams();
  const [reactionCount, setReactionCount] = useState(0);
  const [lastEmotion, setLastEmotion] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const emotions = [
    { emoji: '😊', label: 'Got it', emotion: 'got_it' },
    { emoji: '🤔', label: 'Confused', emotion: 'confused' },
    { emoji: '⚡', label: 'Too fast', emotion: 'too_fast' },
    { emoji: '🐌', label: 'Too slow', emotion: 'too_slow' },
    { emoji: '😵', label: 'Lost thread', emotion: 'lost' },
    { emoji: '🧱', label: 'Need example', emotion: 'need_example' }
  ];

  const handleEmotionClick = async (emotion) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await submitReaction(sessionId, emotion);
      setReactionCount(prev => prev + 1);
      setLastEmotion(emotion);

      // Haptic feedback if available
      if (navigator.vibrate) {
        navigator.vibrate(50);
      }
    } catch (err) {
      console.error('Error submitting reaction:', err);
      setError('Failed to submit reaction. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset last emotion after 2 seconds
  useEffect(() => {
    if (lastEmotion) {
      const timer = setTimeout(() => setLastEmotion(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [lastEmotion]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">ClassSense</h1>
              <p className="text-sm text-gray-600">Student View</p>
            </div>
            <Link
              to="/"
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
            >
              Exit
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Instructions */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-3">
            How are you feeling about the lecture?
          </h2>
          <p className="text-gray-600 mb-4">
            Tap a button below to let your professor know how you're following along.
            Your feedback is anonymous and helps improve the class in real-time.
          </p>

          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">
                Reactions sent: <span className="font-bold">{reactionCount}</span>
              </span>
            </div>
            {lastEmotion && (
              <div className="flex items-center gap-2 text-green-600 font-medium fade-in">
                ✓ Sent!
              </div>
            )}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-300 rounded-lg p-4 mb-6 fade-in">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {/* Emotion Buttons Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {emotions.map((emotion) => (
            <EmotionButton
              key={emotion.emotion}
              emoji={emotion.emoji}
              label={emotion.label}
              emotion={emotion.emotion}
              onClick={handleEmotionClick}
              disabled={isSubmitting}
            />
          ))}
        </div>

        {/* Tips */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
          <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
            <span>💡</span>
            <span>Tips for using ClassSense:</span>
          </h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li className="flex items-start gap-2">
              <span>•</span>
              <span>Don't hesitate to express confusion - it helps everyone!</span>
            </li>
            <li className="flex items-start gap-2">
              <span>•</span>
              <span>Tap multiple times if your feelings change during the lecture</span>
            </li>
            <li className="flex items-start gap-2">
              <span>•</span>
              <span>Your feedback is completely anonymous</span>
            </li>
            <li className="flex items-start gap-2">
              <span>•</span>
              <span>The professor sees patterns, not individual responses</span>
            </li>
          </ul>
        </div>

        {/* Session Info */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500 font-mono">
            Session: {sessionId}
          </p>
        </div>
      </div>
    </div>
  );
}

export default StudentView;
