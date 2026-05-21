const EMOTION_EMOJIS = {
  joy: '😊', sadness: '😢', anger: '😠', fear: '😰', surprise: '😲',
  love: '❤️', gratitude: '🙏', excitement: '🎉', neutral: '😐',
  confusion: '😕', curiosity: '🤔', admiration: '🌟', approval: '👍',
  disapproval: '👎', disgust: '🤢', embarrassment: '😳', desire: '✨',
  optimism: '🌈', pride: '💪', relief: '😌',
};

export default function ChatBubble({ message }) {
  const isUser = message.role === 'user';

  const formatTime = (ts) => {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={`message ${message.role}`}>
      <div className="message-avatar">
        {isUser ? '👤' : '💜'}
      </div>
      <div>
        <div className="message-bubble">
          {message.content}
        </div>
        <div className="message-meta">
          <span>{formatTime(message.created_at)}</span>
          {message.emotion && (
            <span className="emotion-badge">
              {EMOTION_EMOJIS[message.emotion] || '😐'} {message.emotion}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
