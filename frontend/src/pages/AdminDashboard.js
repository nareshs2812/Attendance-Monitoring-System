import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Sidebar from '../components/Sidebar';
import CountdownTimer from '../components/CountdownTimer';
import AttendanceBar from '../components/AttendanceBar';

// ── Generate Code Tab ────────────────────────────────────────
function GenerateCode() {
  const [form, setForm] = useState({ subject: '', period: '' });
  const [activeCode, setActiveCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [usageCount, setUsageCount] = useState(0);
  const pollRef = useRef(null);

  const subjects = ['Data Structures', 'Operating Systems', 'DBMS', 'Computer Networks', 'Software Engineering', 'Mathematics', 'Physics', 'English'];
  const periods = ['Period 1 (8:00-9:00)', 'Period 2 (9:00-10:00)', 'Period 3 (10:10-11:10)', 'Period 4 (11:10-12:10)', 'Period 5 (1:00-2:00)', 'Period 6 (2:00-3:00)', 'Period 7 (3:10-4:10)'];

  const pollUsage = useCallback(async (codeId) => {
    try {
      const res = await axios.get('/api/attendance/codes');
      const found = res.data.find(c => c._id === codeId);
      if (found) setUsageCount(found.usedBy?.length || 0);
    } catch {}
  }, []);

  useEffect(() => {
    if (activeCode) {
      pollRef.current = setInterval(() => pollUsage(activeCode.codeId), 5000);
    }
    return () => clearInterval(pollRef.current);
  }, [activeCode, pollUsage]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await axios.post('/api/attendance/generate-code', form);
      setActiveCode(res.data);
      setUsageCount(0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate code');
    } finally { setLoading(false); }
  };

  const handleExpire = useCallback(() => {
    if (activeCode) setActiveCode(prev => ({ ...prev, expired: true }));
  }, [activeCode]);

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Generate Attendance Code</h1>
        <p>Create a time-limited code for students to mark attendance.</p>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-title">⚙️ Code Configuration</div>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleGenerate}>
            <div className="form-group">
              <label>Subject</label>
              <select required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>
                <option value="">Select subject...</option>
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Period</label>
              <select required value={form.period} onChange={e => setForm({ ...form, period: e.target.value })}>
                <option value="">Select period...</option>
                {periods.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? '⏳ Generating...' : '🔑 Generate Code (5 min)'}
            </button>
          </form>

          <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '8px', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.8 }}>
            <strong style={{ color: 'var(--text-secondary)' }}>⚡ How it works:</strong><br />
            • Unique code generated per session<br />
            • Valid for exactly 5 minutes<br />
            • One-time use per student (anti-proxy)<br />
            • Auto-marks absent after expiry
          </div>

          <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(6,182,212,0.07)', border: '1px solid rgba(6,182,212,0.2)', borderRadius: '8px', fontSize: '0.82rem' }}>
            <div style={{ fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: '0.4rem' }}>📍 Geofencing Active</div>
            <div style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>
              Students must be within <strong style={{ color: 'var(--text-secondary)' }}>300 metres</strong> of<br />
              <strong style={{ color: 'var(--text-secondary)' }}>Sri Eshwar College of Engineering</strong><br />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>10.8280°N, 77.0605°E</span>
            </div>
          </div>
        </div>

        {activeCode ? (
          <div className="card">
            <div className="card-title">🟢 Active Code</div>
            <div className="code-display" style={{ marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                {activeCode.subject} • {activeCode.period}
              </div>
              <div className="code-value">{activeCode.code}</div>
              <div className="code-meta">Share this code with students</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <CountdownTimer expiresAt={activeCode.expiresAt} onExpire={handleExpire} />
            </div>

            <div style={{
              display: 'flex', justifyContent: 'space-around',
              padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '8px'
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-green)' }}>
                  {usageCount}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Students Marked</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.8rem', fontWeight: 800, color: activeCode.expired ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                  {activeCode.expired ? '🔒' : '🟢'}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {activeCode.expired ? 'Locked' : 'Active'}
                </div>
              </div>
            </div>

            {activeCode.expired && (
              <div className="alert alert-warning" style={{ marginTop: '1rem' }}>
                🔒 Code expired. Absent marking in progress...
              </div>
            )}
          </div>
        ) : (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '280px', opacity: 0.5 }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔑</div>
            <p style={{ color: 'var(--text-muted)' }}>No active code yet. Generate one to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Analytics Tab ────────────────────────────────────────────
function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/admin/analytics').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  const { overview = {}, subjectStats = [], lowAttendance = [] } = data || {};
  const pieData = [
    { name: 'Present', value: overview.presentCount || 0, color: '#10b981' },
    { name: 'Absent', value: overview.absentCount || 0, color: '#ef4444' },
    { name: 'Leave', value: overview.leaveCount || 0, color: '#f59e0b' },
  ];
  const barData = subjectStats.map(s => ({
    name: s.subject?.split(' ')[0] || s._id,
    percentage: Math.round(s.percentage || 0),
    present: s.present, total: s.total
  }));

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Analytics Overview</h1>
        <p>Monitor attendance trends and student performance.</p>
      </div>

      <div className="stats-grid">
        {[
          { label: 'Total Students', value: overview.totalStudents, color: 'blue', icon: '👥' },
          { label: 'Total Records', value: overview.totalRecords, color: 'purple', icon: '📊' },
          { label: 'Present', value: overview.presentCount, color: 'green', icon: '✅' },
          { label: 'Absent', value: overview.absentCount, color: 'red', icon: '❌' },
          { label: 'On Leave', value: overview.leaveCount, color: 'amber', icon: '🏖️' },
          { label: 'Codes Generated', value: overview.totalCodes, color: 'blue', icon: '🔑' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">{s.value ?? 0}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-title">📊 Subject-wise Attendance %</div>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2f4a" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: '#111927', border: '1px solid #1e2f4a', borderRadius: '8px' }}
                  labelStyle={{ color: '#f0f6ff' }} itemStyle={{ color: '#06b6d4' }}
                />
                <Bar dataKey="percentage" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>No data yet</p>
          )}
        </div>

        <div className="card">
          <div className="card-title">🥧 Overall Distribution</div>
          {overview.totalRecords > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#111927', border: '1px solid #1e2f4a', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '0.8rem', color: '#94a3b8' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem' }}>No data yet</p>
          )}
        </div>
      </div>

      {lowAttendance.length > 0 && (
        <div className="card">
          <div className="card-title">🚨 Low Attendance Alerts (&lt;75%)</div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Student</th><th>Roll No.</th><th>Present/Total</th><th>Attendance</th></tr>
              </thead>
              <tbody>
                {lowAttendance.map((item, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{item.student.name}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{item.student.rollNumber || '—'}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{item.present}/{item.total}</td>
                    <td style={{ minWidth: '160px' }}>
                      <AttendanceBar percentage={item.percentage} showLabel={false} height={5} />
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-red)', marginTop: '0.2rem', display: 'block' }}>{item.percentage}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Students Tab ─────────────────────────────────────────────
function Students() {
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    axios.get('/api/admin/students').then(r => setStudents(r.data)).finally(() => setLoading(false));
  }, []);

  const viewStudent = async (student) => {
    setSelected(student);
    const res = await axios.get(`/api/admin/student/${student._id}/attendance`);
    setDetail(res.data);
  };

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.rollNumber || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.department || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Student Management</h1>
        <p>View and monitor all enrolled students.</p>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div style={{ marginBottom: '1rem' }}>
            <input type="text" placeholder="🔍 Search students..." value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', padding: '0.65rem 1rem', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', fontFamily: 'var(--font-body)' }} />
          </div>
          <div style={{ maxHeight: '520px', overflowY: 'auto' }}>
            {filtered.map(s => (
              <div key={s._id} onClick={() => viewStudent(s)}
                style={{
                  padding: '0.875rem', borderRadius: '8px', cursor: 'pointer', marginBottom: '0.5rem',
                  background: selected?._id === s._id ? 'rgba(59,130,246,0.1)' : 'var(--bg-secondary)',
                  border: `1px solid ${selected?._id === s._id ? 'var(--accent-blue)' : 'var(--border)'}`,
                  transition: 'all 0.15s'
                }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{s.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {s.rollNumber || 'No roll'} • {s.department || 'N/A'} {s.year ? `• Yr ${s.year}` : ''}
                    </div>
                  </div>
                  <span style={{ fontSize: '1.2rem' }}>→</span>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No students found</p>
            )}
          </div>
        </div>

        {detail ? (
          <div className="card">
            <div className="card-title">👤 {detail.student?.name}</div>
            <div style={{ marginBottom: '1rem', fontSize: '0.82rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {detail.student?.email} • {detail.student?.rollNumber || 'No Roll'} • {detail.student?.department || 'N/A'}
            </div>

            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: '1rem' }}>
              {[
                { label: 'Total', value: detail.stats?.total, color: 'blue' },
                { label: 'Present', value: detail.stats?.present, color: 'green' },
                { label: 'Absent', value: detail.stats?.absent, color: 'red' },
                { label: 'Leave', value: detail.stats?.leave, color: 'amber' },
              ].map(s => (
                <div key={s.label} className={`stat-card ${s.color}`} style={{ padding: '0.75rem' }}>
                  <div className="stat-value" style={{ fontSize: '1.4rem' }}>{s.value || 0}</div>
                  <div className="stat-label" style={{ fontSize: '0.7rem' }}>{s.label}</div>
                </div>
              ))}
            </div>

            <AttendanceBar percentage={detail.stats?.percentage || 0} />

            <div style={{ marginTop: '1rem', maxHeight: '260px', overflowY: 'auto' }}>
              <table style={{ fontSize: '0.8rem' }}>
                <thead>
                  <tr><th>Date</th><th>Subject</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {detail.records?.slice(0, 20).map(r => (
                    <tr key={r._id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                        {new Date(r.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </td>
                      <td>{r.subject}</td>
                      <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '280px', opacity: 0.5 }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👤</div>
            <p style={{ color: 'var(--text-muted)' }}>Select a student to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── All Attendance Tab ───────────────────────────────────────
function AllAttendance() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ subject: '', date: '' });

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.subject) params.subject = filter.subject;
      if (filter.date) params.date = filter.date;
      const res = await axios.get('/api/attendance/all', { params });
      setRecords(res.data);
    } finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { fetch(); }, [fetch]);

  const subjects = ['Data Structures', 'Operating Systems', 'DBMS', 'Computer Networks', 'Software Engineering', 'Mathematics', 'Physics', 'English'];

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>All Attendance Records</h1>
        <p>View and filter attendance across all students and subjects.</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
            <label>Filter by Subject</label>
            <select value={filter.subject} onChange={e => setFilter({ ...filter, subject: e.target.value })}>
              <option value="">All Subjects</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
            <label>Filter by Date</label>
            <input type="date" value={filter.date} onChange={e => setFilter({ ...filter, date: e.target.value })} />
          </div>
          <button className="btn btn-outline" onClick={() => setFilter({ subject: '', date: '' })}>
            🔄 Reset
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div className="card-title" style={{ marginBottom: 0 }}>📋 Records ({records.length})</div>
        </div>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Date</th><th>Student</th><th>Roll No.</th><th>Subject</th><th>Period</th><th>Status</th></tr>
              </thead>
              <tbody>
                {records.map(r => (
                  <tr key={r._id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                      {new Date(r.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{r.student?.name}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{r.student?.rollNumber || '—'}</td>
                    <td>{r.subject}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.period || '—'}</td>
                    <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                  </tr>
                ))}
                {records.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>No records found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Code Usage Tab ───────────────────────────────────────────
function CodeUsage() {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/attendance/codes').then(r => setCodes(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Code Usage Tracker</h1>
        <p>Monitor all generated attendance codes and their usage.</p>
      </div>

      <div className="card">
        <div className="card-title">🔑 Generated Codes</div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>Code</th><th>Subject</th><th>Period</th><th>Generated</th><th>Expires</th><th>Used By</th><th>Status</th></tr>
            </thead>
            <tbody>
              {codes.map(c => {
                const expired = new Date() > new Date(c.expiresAt);
                return (
                  <tr key={c._id}>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-cyan)', letterSpacing: '0.1em' }}>
                        {c.code}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{c.subject}</td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.period}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                      {new Date(c.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                      {new Date(c.expiresAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontWeight: 700,
                        color: (c.usedBy?.length || 0) > 0 ? 'var(--accent-green)' : 'var(--text-muted)'
                      }}>
                        {c.usedBy?.length || 0}
                      </span>
                      {c.usedBy?.length > 0 && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                          {c.usedBy.slice(0, 2).map(u => u.name || 'Student').join(', ')}
                          {c.usedBy.length > 2 && ` +${c.usedBy.length - 2} more`}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${c.isActive && !expired ? 'badge-approved' : 'badge-absent'}`}>
                        {c.isActive && !expired ? '🟢 Active' : '🔒 Expired'}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {codes.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>No codes generated yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Leave Management Tab (Admin) ─────────────────────────────
function LeaveReview() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [comment, setComment] = useState('');

  const fetch = useCallback(async () => {
    setLoading(true);
    const res = await axios.get('/api/leave/all');
    setLeaves(res.data);
    setLoading(false);
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const handleReview = async (id, status) => {
    setProcessing(id + status);
    try {
      await axios.patch(`/api/leave/${id}/review`, { status, adminComment: comment });
      setComment('');
      fetch();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update');
    } finally { setProcessing(null); }
  };

  const pending = leaves.filter(l => l.status === 'pending');
  const reviewed = leaves.filter(l => l.status !== 'pending');

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Leave Management</h1>
        <p>Review and manage student leave requests.</p>
      </div>

      {pending.length > 0 && (
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: '1rem', marginBottom: '1rem', color: 'var(--accent-amber)' }}>
            ⏳ Pending Requests ({pending.length})
          </div>
          {pending.map(l => (
            <div key={l._id} className="card" style={{ marginBottom: '1rem', borderColor: 'rgba(245,158,11,0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.3rem' }}>
                    {l.student?.name}
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                      {l.student?.rollNumber}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>
                    📅 {new Date(l.fromDate).toLocaleDateString()} → {new Date(l.toDate).toLocaleDateString()}
                    {l.subject && <span style={{ marginLeft: '0.5rem', color: 'var(--accent-cyan)' }}>• {l.subject}</span>}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{l.reason}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: '220px' }}>
                  <input type="text" placeholder="Admin comment (optional)"
                    style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-primary)', fontFamily: 'var(--font-body)', fontSize: '0.82rem' }}
                    onChange={e => setComment(e.target.value)} />
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-success btn-sm" style={{ flex: 1 }}
                      disabled={processing === l._id + 'approved'}
                      onClick={() => handleReview(l._id, 'approved')}>
                      ✅ Approve
                    </button>
                    <button className="btn btn-danger btn-sm" style={{ flex: 1 }}
                      disabled={processing === l._id + 'rejected'}
                      onClick={() => handleReview(l._id, 'rejected')}>
                      ❌ Reject
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="card-title">📋 Reviewed Requests</div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>Student</th><th>Subject</th><th>From</th><th>To</th><th>Status</th><th>Comment</th></tr>
            </thead>
            <tbody>
              {reviewed.map(l => (
                <tr key={l._id}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{l.student?.name}</td>
                  <td>{l.subject || '—'}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{new Date(l.fromDate).toLocaleDateString()}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{new Date(l.toDate).toLocaleDateString()}</td>
                  <td><span className={`badge badge-${l.status}`}>{l.status}</span></td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{l.adminComment || '—'}</td>
                </tr>
              ))}
              {reviewed.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No reviewed requests</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Main Admin Dashboard ─────────────────────────────────────
export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('generate');
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    axios.get('/api/leave/all').then(r => {
      setPendingCount(r.data.filter(l => l.status === 'pending').length);
    }).catch(() => {});
  }, [activeTab]);

  const navItems = [
    {
      label: 'Attendance',
      items: [
        { id: 'generate', icon: '🔑', label: 'Generate Code' },
        { id: 'all-attendance', icon: '📋', label: 'All Records' },
        { id: 'code-usage', icon: '📊', label: 'Code Usage' },
      ]
    },
    {
      label: 'Management',
      items: [
        { id: 'students', icon: '👥', label: 'Students' },
        { id: 'analytics', icon: '📈', label: 'Analytics' },
        { id: 'leave', icon: '🏖️', label: 'Leave Requests', badge: pendingCount > 0 ? pendingCount : null },
      ]
    }
  ];

  const tabs = {
    generate: <GenerateCode />,
    analytics: <Analytics />,
    students: <Students />,
    'all-attendance': <AllAttendance />,
    'code-usage': <CodeUsage />,
    leave: <LeaveReview />,
  };

  return (
    <div className="dashboard">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} navItems={navItems} />
      <main className="main-content">{tabs[activeTab]}</main>
    </div>
  );
}
