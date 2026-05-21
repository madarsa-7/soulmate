import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import ChatPage from './pages/ChatPage';
import DiaryPage from './pages/DiaryPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';

const navItems = [
  { path: '/', icon: '💬', label: 'Chat' },
  { path: '/diary', icon: '📔', label: 'Diary' },
  { path: '/analytics', icon: '📊', label: 'Analytics' },
  { path: '/settings', icon: '⚙️', label: 'Settings' },
];

function TopNav() {
  return (
    <header className="top-nav">
      <div className="top-nav-inner">
        <div className="top-nav-brand">
          <div className="brand-icon">S</div>
          <span className="brand-name">Soulmate</span>
        </div>
        <nav className="top-nav-links">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <TopNav />
        <main className="main-view">
          <Routes>
            <Route path="/" element={<ChatPage />} />
            <Route path="/diary" element={<div className="page-container"><DiaryPage /></div>} />
            <Route path="/analytics" element={<div className="page-container"><AnalyticsPage /></div>} />
            <Route path="/settings" element={<div className="page-container"><SettingsPage /></div>} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
