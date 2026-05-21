import { useState, useEffect } from 'react';
import { getDiaryEntries, createDiaryEntry, deleteDiaryEntry, searchDiary } from '../services/api';
import DiaryCard from '../components/DiaryCard';

const MOODS = [
  { emoji: '😊', label: 'Happy' }, { emoji: '😢', label: 'Sad' },
  { emoji: '😠', label: 'Angry' }, { emoji: '😰', label: 'Anxious' },
  { emoji: '🥰', label: 'Loved' }, { emoji: '😌', label: 'Calm' },
  { emoji: '🎉', label: 'Excited' }, { emoji: '😔', label: 'Down' },
  { emoji: '🤔', label: 'Thoughtful' }, { emoji: '😐', label: 'Neutral' },
];

export default function DiaryPage() {
  const [entries, setEntries] = useState([]);
  const [showEditor, setShowEditor] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', mood: '', tags: '' });
  const [saving, setSaving] = useState(false);

  const loadEntries = () => {
    getDiaryEntries().then(data => setEntries(data.entries || [])).catch(() => {});
  };

  useEffect(() => { loadEntries(); }, []);

  const handleSave = async () => {
    if (!form.content.trim()) return;
    setSaving(true);
    try {
      await createDiaryEntry({
        title: form.title || null,
        content: form.content,
        mood: form.mood || null,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      });
      setForm({ title: '', content: '', mood: '', tags: '' });
      setShowEditor(false);
      loadEntries();
    } catch (err) { console.error(err); }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this entry?')) return;
    await deleteDiaryEntry(id);
    loadEntries();
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) { setSearchResults(null); return; }
    const data = await searchDiary(searchQuery);
    setSearchResults(data.results || []);
  };

  const formatDate = (ts) => new Date(ts).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });

  const displayEntries = searchResults !== null ? searchResults : entries;

  return (
    <div>
      <div className="diary-header">
        <h2>📔 Personal Diary</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="search-bar">
            <span>🔍</span>
            <input
              placeholder="Semantic search..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button className="btn btn-primary" onClick={() => setShowEditor(true)}>
            ✏️ New Entry
          </button>
        </div>
      </div>

      {searchResults !== null && (
        <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {searchResults.length} results for "{searchQuery}"
          </span>
          <button className="btn btn-secondary" style={{ padding: '4px 12px', fontSize: 12 }}
            onClick={() => { setSearchResults(null); setSearchQuery(''); }}>Clear</button>
        </div>
      )}

      {displayEntries.length === 0 ? (
        <div className="empty-state">
          <div className="icon">📔</div>
          <h3>{searchResults !== null ? 'No results found' : 'Your diary is empty'}</h3>
          <p>{searchResults !== null ? 'Try a different search query' : 'Start journaling your thoughts and feelings. I\'ll use them to understand you better!'}</p>
        </div>
      ) : (
        <div className="diary-grid">
          {displayEntries.map(entry => (
            <DiaryCard key={entry.id} entry={entry} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {showEditor && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowEditor(false)}>
          <div className="modal">
            <h3>✏️ New Diary Entry</h3>
            <div className="form-group">
              <label>Title (optional)</label>
              <input className="form-input" value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="Give your entry a title..." />
            </div>
            <div className="form-group">
              <label>How are you feeling?</label>
              <div className="mood-selector">
                {MOODS.map(m => (
                  <button key={m.label}
                    className={`mood-btn ${form.mood === `${m.emoji} ${m.label}` ? 'active' : ''}`}
                    onClick={() => setForm({ ...form, mood: `${m.emoji} ${m.label}` })}
                    title={m.label}>
                    {m.emoji}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>What's on your mind?</label>
              <textarea className="form-textarea" value={form.content}
                onChange={e => setForm({ ...form, content: e.target.value })}
                placeholder="Write your thoughts, feelings, or daily update..." />
            </div>
            <div className="form-group">
              <label>Tags (comma separated)</label>
              <input className="form-input" value={form.tags}
                onChange={e => setForm({ ...form, tags: e.target.value })}
                placeholder="work, personal, goals..." />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditor(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.content.trim()}>
                {saving ? 'Saving...' : '💾 Save Entry'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
