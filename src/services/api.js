const API = 'http://localhost:8000';

// ─── Sessions ──────────────────────────────────────────
export async function getSessions() {
  const res = await fetch(`${API}/api/chat/sessions`);
  if (!res.ok) throw new Error('Failed to load sessions');
  return res.json();
}

export async function createSession() {
  const res = await fetch(`${API}/api/chat/sessions`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to create session');
  return res.json();
}

export async function deleteSession(sessionId) {
  const res = await fetch(`${API}/api/chat/sessions/${sessionId}`, { method: 'DELETE' });
  return res.json();
}

// ─── Chat ──────────────────────────────────────────────
export async function sendMessage(message, sessionId = 'default') {
  const res = await fetch(`${API}/api/chat/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, session_id: sessionId }),
  });
  if (!res.ok) throw new Error('Chat request failed');
  return res.json();
}

export async function getChatHistory(sessionId = 'default', page = 1) {
  const res = await fetch(`${API}/api/chat/history?session_id=${sessionId}&page=${page}`);
  if (!res.ok) throw new Error('Failed to load history');
  return res.json();
}

export async function clearChatHistory(sessionId = 'default') {
  const res = await fetch(`${API}/api/chat/history?session_id=${sessionId}`, { method: 'DELETE' });
  return res.json();
}

// ─── Diary ─────────────────────────────────────────────
export async function createDiaryEntry(entry) {
  const res = await fetch(`${API}/api/diary/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  return res.json();
}

export async function getDiaryEntries(page = 1) {
  const res = await fetch(`${API}/api/diary/?page=${page}`);
  return res.json();
}

export async function deleteDiaryEntry(id) {
  const res = await fetch(`${API}/api/diary/${id}`, { method: 'DELETE' });
  return res.json();
}

export async function searchDiary(query) {
  const res = await fetch(`${API}/api/diary/search?q=${encodeURIComponent(query)}`);
  return res.json();
}

// ─── Analytics ─────────────────────────────────────────
export async function getEmotionData(days = 30) {
  const res = await fetch(`${API}/api/analytics/emotions?days=${days}`);
  return res.json();
}

export async function getActivityData(days = 30) {
  const res = await fetch(`${API}/api/analytics/activity?days=${days}`);
  return res.json();
}

export async function getStreakData() {
  const res = await fetch(`${API}/api/analytics/streak`);
  return res.json();
}

export async function getWeeklySummary() {
  const res = await fetch(`${API}/api/analytics/summary`);
  return res.json();
}

export async function getTopEmotions(days = 30) {
  const res = await fetch(`${API}/api/analytics/top-emotions?days=${days}`);
  return res.json();
}
