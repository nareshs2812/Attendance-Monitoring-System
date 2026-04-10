import React from 'react';

export default function AttendanceBar({ percentage, showLabel = true, height = 8 }) {
  const color = percentage >= 75 ? 'high' : percentage >= 50 ? 'medium' : 'low';
  const emoji = percentage >= 75 ? '✅' : percentage >= 50 ? '⚠️' : '🚨';

  return (
    <div>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {emoji} Attendance
          </span>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 700,
            color: percentage >= 75 ? 'var(--accent-green)' : percentage >= 50 ? 'var(--accent-amber)' : 'var(--accent-red)'
          }}>
            {percentage}%
          </span>
        </div>
      )}
      <div className="progress-bar" style={{ height }}>
        <div className={`progress-fill ${color}`} style={{ width: `${percentage}%` }} />
      </div>
      {percentage < 75 && showLabel && (
        <div style={{ fontSize: '0.72rem', color: 'var(--accent-red)', marginTop: '0.3rem' }}>
          ⚠️ Below 75% threshold — {Math.ceil((0.75 * (100) - percentage) / (1 - 0.75))} more classes needed
        </div>
      )}
    </div>
  );
}
