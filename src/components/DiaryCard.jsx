export default function DiaryCard({ entry, onDelete }) {
  const formatDate = (ts) => new Date(ts).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });

  return (
    <div className="diary-card">
      <div className="diary-card-header">
        <span className="diary-card-mood">{entry.mood?.split(' ')[0] || '📝'}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="diary-card-date">{formatDate(entry.created_at)}</span>
          {onDelete && (
            <button
              className="btn btn-icon btn-danger"
              onClick={(e) => { e.stopPropagation(); onDelete(entry.id); }}
              style={{ width: 28, height: 28, fontSize: 12 }}
            >
              ✕
            </button>
          )}
        </div>
      </div>
      {entry.title && <div className="diary-card-title">{entry.title}</div>}
      <div className="diary-card-content">{entry.content}</div>
      {entry.similarity != null && (
        <div style={{ marginTop: 8, fontSize: 11, color: 'var(--accent-secondary)' }}>
          {Math.round(entry.similarity * 100)}% relevant
        </div>
      )}
      {entry.tags?.length > 0 && (
        <div className="diary-card-tags">
          {entry.tags.map((t, i) => <span key={i} className="diary-tag">{t}</span>)}
        </div>
      )}
    </div>
  );
}
