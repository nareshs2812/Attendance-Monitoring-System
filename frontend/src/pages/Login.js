import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'admin' ? '/admin' : '/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-content">
          <div className="hero-logo">🎓</div>
          <h1>Smart ERP Attendance System</h1>
          <p>Secure, intelligent attendance tracking powered by time-based verification.</p>
          <div className="hero-features">
            {[
              'Time-locked 5-minute attendance codes',
              'Anti-proxy one-time code usage',
              'Real-time analytics dashboard',
              'Leave management & approvals',
              'Auto-absent marking system',
              'Attendance ranking & alerts'
            ].map((f, i) => (
              <div key={i} className="hero-feature">
                <span className="dot"></span>
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-form-box fade-in">
          <h2>Welcome back</h2>
          <p className="subtitle">Sign in to your account to continue</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" placeholder="you@college.edu" required
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" placeholder="Enter your password" required
                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <button type="button" className="btn btn-outline btn-sm"
                  onClick={() => setForm({ email: 'suba@sece.ac.in', password: 'sece@2026' })}>
                  👨‍💼 Admin (Suba)
                </button>
                <button type="button" className="btn btn-outline btn-sm"
                  onClick={() => setForm({ email: 'aravind.kumar@sece.ac.in', password: 'sece@123' })}>
                  👨‍🎓 Student
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? '⏳ Signing in...' : '🔐 Sign In'}
            </button>
          </form>

          <div className="auth-link">
            Don't have an account? <Link to="/register">Register here</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
