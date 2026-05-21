const EMOTION_EMOJIS = {
  joy: '😊', sadness: '😢', anger: '😠', fear: '😰', surprise: '😲',
  love: '❤️', gratitude: '🙏', excitement: '🎉', neutral: '😐',
  confusion: '😕', curiosity: '🤔', admiration: '🌟', approval: '👍',
  disapproval: '👎', disgust: '🤢', embarrassment: '😳', desire: '✨',
  optimism: '🌈', pride: '💪', relief: '😌',
};

export default function EmotionIndicator({ emotion }) {
  if (!emotion) return null;

  const emoji = EMOTION_EMOJIS[emotion.emotion] || '😐';
  const confidence = Math.round((emotion.score || 0) * 100);

  return (
    <div className="emotion-badge" style={{ fontSize: 13, padding: '4px 12px' }}>
      <span style={{ fontSize: 16 }}>{emoji}</span>
      <span>{emotion.emotion}</span>
      <span style={{ opacity: 0.7 }}>({confidence}%)</span>
    </div>
  );
}
