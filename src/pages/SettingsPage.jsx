import { useState } from 'react';
import { clearChatHistory } from '../services/api';

export default function SettingsPage() {
  const [name, setName] = useState(() => localStorage.getItem('soulmate_name') || '');
  const [saved, setSaved] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleSaveName = () => {
    localStorage.setItem('soulmate_name', name);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClearChat = async () => {
    if (!confirm('Are you sure? This will delete all your chat history.')) return;
    setClearing(true);
    try {
      await clearChatHistory();
      alert('Chat history cleared!');
    } catch (e) {
      alert('Failed to clear history');
    }
    setClearing(false);
  };

  const handleExportData = async () => {
    try {
      const [chatRes, diaryRes] = await Promise.all([
        fetch('http://localhost:8000/api/chat/history?limit=10000').then(r => r.json()),
        fetch('http://localhost:8000/api/diary/?limit=10000').then(r => r.json()),
      ]);
      const data = {
        exported_at: new Date().toISOString(),
        user_name: name,
        messages: chatRes.messages || [],
        diary_entries: diaryRes.entries || [],
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soulmate-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Failed to export data. Is the server running?');
    }
  };

  return (
    <div className="settings-container">
      <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 32 }}>⚙️ Settings</h2>

      <div className="settings-section">
        <h3>👤 Profile</h3>
        <div className="form-group">
          <label>Your Name</label>
          <div style={{ display: 'flex', gap: 12 }}>
            <input className="form-input" value={name}
              onChange={e => setName(e.target.value)}
              placeholder="What should I call you?"
              style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={handleSaveName}>
              {saved ? '✓ Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3>💾 Data Management</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button className="btn btn-secondary" onClick={handleExportData}>
            📥 Export All Data (JSON)
          </button>
          <button className="btn btn-danger" onClick={handleClearChat} disabled={clearing}>
            {clearing ? 'Clearing...' : '🗑️ Clear Chat History'}
          </button>
        </div>
      </div>

      <div className="settings-section">
        <h3>ℹ️ About</h3>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.8 }}>
          <p><strong>Soulmate AGI</strong> — Your emotionally intelligent digital companion</p>
          <p>Version 1.0.0</p>
          <p style={{ marginTop: 8 }}>
            Built with FastAPI, sentence-transformers, RoBERTa GoEmotions,
            PostgreSQL + pgvector, React, and Google Gemini.
          </p>
          <p style={{ marginTop: 8, color: 'var(--text-muted)' }}>
            Your conversations and diary entries are stored locally in your PostgreSQL database.
            No data is sent to third parties except your chat messages to Google Gemini for response generation.
          </p>
        </div>
      </div>
    </div>
  );
}
