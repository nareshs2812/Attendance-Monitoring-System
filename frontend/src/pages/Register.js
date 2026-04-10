import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: 'student', rollNumber: '', department: '', year: '', phone: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match');
    }
    setLoading(true);
    try {
      const user = await register(form);
      navigate(user.role === 'admin' ? '/admin' : '/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally { setLoading(false); }
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-content">
          <div className="hero-logo">🎓</div>
          <h1>Join the ERP System</h1>
          <p>Create your account to start tracking attendance with smart verification.</p>
          <div className="hero-features">
            {[
              'Secure JWT authentication',
              'Role-based access control',
              'Real-time attendance tracking',
              'Smart leave management',
              'Performance analytics',
              'Attendance ranking board'
            ].map((f, i) => (
              <div key={i} className="hero-feature">
                <span className="dot"></span><span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="auth-form-panel" style={{ overflowY: 'auto' }}>
        <div className="auth-form-box fade-in">
          <h2>Create Account</h2>
          <p className="subtitle">Fill in your details to get started</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Account Type</label>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                {['student', 'admin'].map(r => (
                  <label key={r} style={{
                    flex: 1, padding: '0.65rem', borderRadius: '8px', cursor: 'pointer',
                    border: `2px solid ${form.role === r ? 'var(--accent-blue)' : 'var(--border)'}`,
                    background: form.role === r ? 'rgba(59,130,246,0.1)' : 'var(--bg-card)',
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    color: form.role === r ? 'var(--accent-blue)' : 'var(--text-secondary)',
                    transition: 'all 0.2s', fontSize: '0.9rem', fontWeight: 500
                  }}>
                    <input type="radio" name="role" value={r} checked={form.role === r}
                      onChange={() => set('role', r)} style={{ display: 'none' }} />
                    {r === 'student' ? '👨‍🎓' : '👨‍💼'} {r.charAt(0).toUpperCase() + r.slice(1)}
                  </label>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Full Name</label>
              <input type="text" placeholder="Your full name" required
                value={form.name} onChange={e => set('name', e.target.value)} />
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input type="email" placeholder="you@college.edu" required
                value={form.email} onChange={e => set('email', e.target.value)} />
            </div>

            {form.role === 'student' && (
              <>
                <div className="form-row">
                  <div className="form-group">
                    <label>Roll Number</label>
                    <input type="text" placeholder="CS2021001"
                      value={form.rollNumber} onChange={e => set('rollNumber', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Year</label>
                    <select value={form.year} onChange={e => set('year', e.target.value)}>
                      <option value="">Select Year</option>
                      {[1,2,3,4].map(y => <option key={y} value={y}>Year {y}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Department</label>
                    <select value={form.department} onChange={e => set('department', e.target.value)}>
                      <option value="">Select Dept</option>
                      {['CSE','ECE','EEE','MECH','CIVIL','IT','AIDS','AIML'].map(d =>
                        <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Phone</label>
                    <input type="tel" placeholder="9876543210"
                      value={form.phone} onChange={e => set('phone', e.target.value)} />
                  </div>
                </div>
              </>
            )}

            <div className="form-row">
              <div className="form-group">
                <label>Password</label>
                <input type="password" placeholder="Min. 6 characters" required minLength={6}
                  value={form.password} onChange={e => set('password', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Confirm Password</label>
                <input type="password" placeholder="Repeat password" required
                  value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? '⏳ Creating account...' : '🚀 Create Account'}
            </button>
          </form>

          <div className="auth-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
