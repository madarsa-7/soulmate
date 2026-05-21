import { useState, useEffect, useRef } from 'react';
import { sendMessage, getChatHistory, getSessions, createSession, deleteSession } from '../services/api';
import ChatBubble from '../components/ChatBubble';
import EmotionIndicator from '../components/EmotionIndicator';

export default function ChatPage() {
  const [view, setView] = useState('sessions'); // 'sessions' or 'chat'
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [currentEmotion, setCurrentEmotion] = useState(null);
  const [contextInfo, setContextInfo] = useState(null);
  const messagesEnd = useRef(null);
  const inputRef = useRef(null);

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    setSessionsLoading(true);
    try {
      const data = await getSessions();
      setSessions(data.sessions || []);
    } catch {
      setSessions([]);
    }
    setSessionsLoading(false);
  };

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const openSession = async (sessionId) => {
    setActiveSession(sessionId);
    setView('chat');
    setMessages([]);
    try {
      const data = await getChatHistory(sessionId);
      if (data.messages) setMessages(data.messages);
    } catch {}
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleNewChat = async () => {
    try {
      const data = await createSession();
      setActiveSession(data.session_id);
      setMessages([]);
      setView('chat');
      setCurrentEmotion(null);
      setContextInfo(null);
      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (err) {
      console.error('Failed to create session:', err);
    }
  };

  const handleDeleteSession = async (e, sessionId) => {
    e.stopPropagation();
    if (!confirm('Delete this conversation?')) return;
    try {
      await deleteSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (activeSession === sessionId) {
        setView('sessions');
        setActiveSession(null);
      }
    } catch {}
  };

  const handleBack = () => {
    setView('sessions');
    setActiveSession(null);
    setCurrentEmotion(null);
    setContextInfo(null);
    loadSessions();
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { role: 'user', content: text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setContextInfo(null);

    try {
      const data = await sendMessage(text, activeSession);
      const assistantMsg = {
        role: 'assistant', content: data.response,
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, assistantMsg]);
      setCurrentEmotion(data.emotion);
      if (data.memories_used > 0 || data.diary_context_used > 0) {
        setContextInfo({ memories: data.memories_used, diary: data.diary_context_used });
      }
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "Can't reach the server right now — is it running? 💭",
        created_at: new Date().toISOString(),
      }]);
    }
    setLoading(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatDate = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    const now = new Date();
    const diff = now - d;
    if (diff < 86400000) return 'Today';
    if (diff < 172800000) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // ─── Sessions List View ──────────────────────────────
  if (view === 'sessions') {
    return (
      <div className="sessions-page">
        <div className="sessions-hero">
          <div className="hero-glow" />
          <h1>Your Conversations</h1>
          <p>Pick up where you left off, or start something new.</p>
          <button className="new-chat-btn" onClick={handleNewChat}>
            <span className="plus">+</span>
            New Chat
          </button>
        </div>

        <div className="sessions-list">
          {sessionsLoading ? (
            <div className="sessions-loading">
              <div className="pulse-ring" />
              <p>Loading chats...</p>
            </div>
          ) : sessions.length === 0 ? (
            <div className="sessions-empty">
              <div className="empty-icon">💬</div>
              <h3>No conversations yet</h3>
              <p>Start your first chat — I'd love to hear from you!</p>
            </div>
          ) : (
            sessions.map(s => (
              <div
                key={s.id}
                className="session-card"
                onClick={() => openSession(s.id)}
              >
                <div className="session-card-left">
                  <div className="session-avatar">💬</div>
                  <div className="session-info">
                    <h4>{s.title || 'New Chat'}</h4>
                    <p>{s.preview || 'No messages yet'}</p>
                  </div>
                </div>
                <div className="session-card-right">
                  <span className="session-date">{formatDate(s.updated_at)}</span>
                  <span className="session-count">{s.message_count} msgs</span>
                  <button
                    className="session-delete"
                    onClick={(e) => handleDeleteSession(e, s.id)}
                    title="Delete conversation"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ─── Chat View ───────────────────────────────────────
  return (
    <div className="chat-container">
      <div className="chat-header">
        <button className="back-btn" onClick={handleBack}>
          ← Back
        </button>
        <div className="chat-header-center">
          <h2>Soulmate</h2>
          <EmotionIndicator emotion={currentEmotion} />
        </div>
        <div className="chat-header-right" />
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-glow" />
            <div className="icon">💜</div>
            <h3>Hey there!</h3>
            <p>Tell me about your day, share what's on your mind, or just say hi!</p>
          </div>
        )}

        {contextInfo && (
          <div className="memory-indicator">
            🧠 Using {contextInfo.memories} memories
            {contextInfo.diary > 0 && ` + ${contextInfo.diary} diary entries`}
          </div>
        )}

        {messages.map((msg, i) => (
          <ChatBubble key={i} message={msg} />
        ))}

        {loading && (
          <div className="message assistant">
            <div className="message-avatar">💜</div>
            <div className="typing-indicator">
              <div className="typing-dot" />
              <div className="typing-dot" />
              <div className="typing-dot" />
            </div>
          </div>
        )}

        <div ref={messagesEnd} />
      </div>

      <div className="chat-input-area">
        <div className="chat-input-wrapper">
          <textarea
            ref={inputRef}
            className="chat-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Say something..."
            rows={1}
          />
          <button className="send-btn" onClick={handleSend} disabled={loading || !input.trim()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
