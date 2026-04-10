import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ activeTab, setActiveTab, navItems }) {
  const { user, logout } = useAuth();

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">🎓</div>
        <div>
          <div className="logo-text">ERP Attend</div>
          <div className="logo-sub">Smart Attendance System</div>
        </div>
      </div>

      <div className="sidebar-user">
        <div className="user-avatar">{initials}</div>
        <div className="user-name">{user?.name}</div>
        <div className="user-role">
          {user?.role === 'admin' ? '⚙️ Administrator' : `🎓 ${user?.rollNumber || 'Student'}`}
        </div>
        {user?.department && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            {user.department} {user.year ? `• Year ${user.year}` : ''}
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {navItems.map((section, si) => (
          <div key={si} className="nav-section">
            {section.label && <div className="nav-label">{section.label}</div>}
            {section.items.map((item) => (
              <div
                key={item.id}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="icon">{item.icon}</span>
                <span>{item.label}</span>
                {item.badge && (
                  <span style={{
                    marginLeft: 'auto', background: 'var(--accent-red)',
                    color: '#fff', borderRadius: '999px', fontSize: '0.7rem',
                    padding: '0.1rem 0.5rem', fontWeight: 700
                  }}>{item.badge}</span>
                )}
              </div>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="btn btn-outline btn-full btn-sm" onClick={logout}>
          🚪 Sign Out
        </button>
      </div>
    </aside>
  );
}
