import React, { useState } from 'react';

/**
 * EmotionButton - Large touch-friendly button for student feedback
 */
function EmotionButton({ emoji, label, emotion, onClick, disabled }) {
  const [isPressed, setIsPressed] = useState(false);

  const handleClick = () => {
    if (disabled) return;

    setIsPressed(true);
    onClick(emotion);

    // Visual feedback
    setTimeout(() => setIsPressed(false), 300);
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={`
        relative flex flex-col items-center justify-center
        min-h-[80px] md:min-h-[100px]
        p-4 rounded-2xl
        bg-white border-2 border-gray-200
        hover:border-blue-400 hover:shadow-lg
        active:scale-95
        transition-all duration-150
        disabled:opacity-50 disabled:cursor-not-allowed
        ${isPressed ? 'scale-95 bg-blue-50 border-blue-500 shadow-inner' : ''}
      `}
    >
      <div className={`text-4xl md:text-5xl mb-2 ${isPressed ? 'animate-bounce' : ''}`}>
        {emoji}
      </div>
      <div className="text-sm md:text-base font-semibold text-gray-700">
        {label}
      </div>

      {isPressed && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 bg-blue-500 rounded-full opacity-50 animate-ping"></div>
        </div>
      )}
    </button>
  );
}

export default EmotionButton;
