import React, { useState, useEffect } from 'react';

export default function CountdownTimer({ expiresAt, onExpire }) {
  const [timeLeft, setTimeLeft] = useState(0);
  const [total] = useState(5 * 60);

  useEffect(() => {
    const calc = () => {
      const diff = Math.max(0, Math.floor((new Date(expiresAt) - new Date()) / 1000));
      setTimeLeft(diff);
      if (diff === 0 && onExpire) onExpire();
    };
    calc();
    const timer = setInterval(calc, 1000);
    return () => clearInterval(timer);
  }, [expiresAt, onExpire]);

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const progress = timeLeft / total;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const color = progress > 0.5 ? '#10b981' : progress > 0.25 ? '#f59e0b' : '#ef4444';
  const isExpired = timeLeft === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
      <div className="countdown-ring" style={{ width: 130, height: 130 }}>
        <svg width="130" height="130" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="65" cy="65" r={radius} fill="none" stroke="var(--border)" strokeWidth="8" />
          <circle
            cx="65" cy="65" r={radius} fill="none"
            stroke={isExpired ? '#ef4444' : color} strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.9s linear, stroke 0.5s' }}
          />
        </svg>
        <div className="countdown-display">
          <span className="countdown-time" style={{ color: isExpired ? '#ef4444' : color }}>
            {isExpired ? '✗' : `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`}
          </span>
          <span className="countdown-label">{isExpired ? 'expired' : 'remaining'}</span>
        </div>
      </div>
      {!isExpired && (
        <div style={{
          fontSize: '0.75rem', color: 'var(--text-muted)',
          textAlign: 'center', maxWidth: '160px'
        }}>
          Code expires {progress < 0.25 ? '⚠️ very soon!' : 'in ' + mins + 'm ' + secs + 's'}
        </div>
      )}
      {isExpired && (
        <div style={{ fontSize: '0.8rem', color: '#ef4444', fontWeight: 600 }}>
          Code has expired
        </div>
      )}
    </div>
  );
}
