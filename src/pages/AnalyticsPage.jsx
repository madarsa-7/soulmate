import { useState, useEffect } from 'react';
import { getEmotionData, getActivityData, getStreakData, getWeeklySummary, getTopEmotions } from '../services/api';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const EMOTION_COLORS = {
  joy: '#fbbf24', sadness: '#60a5fa', anger: '#f87171', fear: '#a78bfa',
  surprise: '#fb923c', love: '#f472b6', gratitude: '#34d399', excitement: '#fbbf24',
  neutral: '#94a3b8', curiosity: '#38bdf8', admiration: '#c084fc', optimism: '#4ade80',
};

export default function AnalyticsPage() {
  const [emotions, setEmotions] = useState(null);
  const [activity, setActivity] = useState(null);
  const [streak, setStreak] = useState(null);
  const [summary, setSummary] = useState(null);
  const [topEmotions, setTopEmotions] = useState(null);
  const [days, setDays] = useState(30);

  useEffect(() => {
    getEmotionData(days).then(setEmotions).catch(() => {});
    getActivityData(days).then(setActivity).catch(() => {});
    getStreakData().then(setStreak).catch(() => {});
    getWeeklySummary().then(setSummary).catch(() => {});
    getTopEmotions(days).then(setTopEmotions).catch(() => {});
  }, [days]);

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#9b97b0', font: { family: 'Inter' } } } },
    scales: {
      x: { ticks: { color: '#6b6880' }, grid: { color: 'rgba(255,255,255,0.04)' } },
      y: { ticks: { color: '#6b6880' }, grid: { color: 'rgba(255,255,255,0.04)' } },
    },
  };

  const doughnutOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { color: '#9b97b0', padding: 16, font: { family: 'Inter' } } } },
  };

  const emotionDoughnutData = topEmotions?.emotions ? {
    labels: topEmotions.emotions.map(e => e.emotion),
    datasets: [{
      data: topEmotions.emotions.map(e => e.count),
      backgroundColor: topEmotions.emotions.map(e => EMOTION_COLORS[e.emotion] || '#8b5cf6'),
      borderWidth: 0,
    }],
  } : null;

  const activityChartData = activity?.activity ? {
    labels: activity.activity.map(a => new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
    datasets: [{
      label: 'Messages',
      data: activity.activity.map(a => a.message_count),
      backgroundColor: 'rgba(139,92,246,0.4)',
      borderColor: '#8b5cf6',
      borderWidth: 2, borderRadius: 6,
    }],
  } : null;

  const emotionTimelineData = emotions?.timeline ? (() => {
    const dates = [...new Set(emotions.timeline.map(e => e.date))].sort();
    const emotionTypes = [...new Set(emotions.timeline.map(e => e.emotion))];
    return {
      labels: dates.map(d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
      datasets: emotionTypes.slice(0, 5).map(emotion => ({
        label: emotion,
        data: dates.map(d => {
          const found = emotions.timeline.find(e => e.date === d && e.emotion === emotion);
          return found ? found.count : 0;
        }),
        borderColor: EMOTION_COLORS[emotion] || '#8b5cf6',
        backgroundColor: (EMOTION_COLORS[emotion] || '#8b5cf6') + '20',
        tension: 0.4, fill: true, pointRadius: 3,
      })),
    };
  })() : null;

  return (
    <div>
      <div className="diary-header">
        <h2>📊 Emotional Analytics</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          {[7, 14, 30].map(d => (
            <button key={d} className={`btn ${days === d ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 14px', fontSize: 13 }} onClick={() => setDays(d)}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {summary && (
        <div className="summary-card">
          <div className="icon">🧠</div>
          <div>{summary.summary}</div>
        </div>
      )}

      <div className="stat-row">
        <div className="stat-item">
          <div className="stat-big">{summary?.total_messages || 0}</div>
          <div className="stat-label">Messages Sent</div>
        </div>
        <div className="stat-item">
          <div className="stat-big">{summary?.total_diary_entries || 0}</div>
          <div className="stat-label">Diary Entries</div>
        </div>
        <div className="stat-item">
          <div className="stat-big">{streak?.current_streak || 0}</div>
          <div className="stat-label">Day Streak 🔥</div>
        </div>
      </div>

      <div className="analytics-grid">
        <div className="analytics-card">
          <h3>Emotion Timeline</h3>
          <div style={{ height: 250 }}>
            {emotionTimelineData ? <Line data={emotionTimelineData} options={chartOptions} /> :
              <div className="empty-state"><p>No emotion data yet</p></div>}
          </div>
        </div>

        <div className="analytics-card">
          <h3>Mood Distribution</h3>
          <div style={{ height: 250 }}>
            {emotionDoughnutData ? <Doughnut data={emotionDoughnutData} options={doughnutOptions} /> :
              <div className="empty-state"><p>No emotion data yet</p></div>}
          </div>
        </div>

        <div className="analytics-card">
          <h3>Chat Activity</h3>
          <div style={{ height: 250 }}>
            {activityChartData ? <Bar data={activityChartData} options={chartOptions} /> :
              <div className="empty-state"><p>No activity data yet</p></div>}
          </div>
        </div>

        <div className="analytics-card">
          <h3>Top Emotions</h3>
          {topEmotions?.emotions?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {topEmotions.emotions.slice(0, 6).map((e, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 18, width: 28, textAlign: 'center' }}>
                    {{'joy':'😊','sadness':'😢','anger':'😠','fear':'😰','love':'❤️','neutral':'😐','surprise':'😲','gratitude':'🙏','excitement':'🎉','curiosity':'🤔'}[e.emotion] || '😐'}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                      <span>{e.emotion}</span><span style={{ color: 'var(--text-muted)' }}>{e.count}×</span>
                    </div>
                    <div style={{ height: 6, background: 'var(--bg-glass)', borderRadius: 3 }}>
                      <div style={{ height: '100%', borderRadius: 3, background: EMOTION_COLORS[e.emotion] || '#8b5cf6',
                        width: `${(e.count / (topEmotions.emotions[0]?.count || 1)) * 100}%`, transition: 'width 0.5s' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : <div className="empty-state"><p>No data yet</p></div>}
        </div>
      </div>
    </div>
  );
}
