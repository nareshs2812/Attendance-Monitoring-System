import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import CountdownTimer from '../components/CountdownTimer';
import AttendanceBar from '../components/AttendanceBar';

// ── Geofencing config ────────────────────────────────────────
const COLLEGE_LAT = 10.828044980929171;
const COLLEGE_LNG = 77.06049533773736;
const ALLOWED_RADIUS = 300;

function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
}

function useGeolocation() {
  const [location, setLocation] = useState(null);
  const [geoError, setGeoError] = useState(null);
  const [geoLoading, setGeoLoading] = useState(true);

  const refresh = useCallback(() => {
    setGeoLoading(true);
    if (!navigator.geolocation) {
      setGeoError('Geolocation not supported by your browser.');
      setGeoLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const distance = getDistance(latitude, longitude, COLLEGE_LAT, COLLEGE_LNG);
        setLocation({ latitude, longitude, accuracy: Math.round(accuracy), distance, withinZone: distance <= ALLOWED_RADIUS });
        setGeoError(null);
        setGeoLoading(false);
      },
      (err) => {
        setGeoError(err.code === 1 ? 'Location permission denied. Please allow location access in your browser.' : 'Unable to get your location. Please try again.');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  return { location, geoError, geoLoading, refresh };
}

function LocationStatus({ location, geoError, geoLoading, refresh }) {
  if (geoLoading) return (
    <div style={{ display:'flex', alignItems:'center', gap:'0.6rem', padding:'0.75rem 1rem', background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'8px', fontSize:'0.85rem', color:'var(--accent-blue)' }}>
      <div className="spinner" style={{ width:16, height:16, borderWidth:2 }}></div>
      Getting your location...
    </div>
  );
  if (geoError) return (
    <div style={{ padding:'0.75rem 1rem', background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.25)', borderRadius:'8px' }}>
      <div style={{ color:'#fca5a5', marginBottom:'0.5rem', fontSize:'0.85rem' }}>📍 {geoError}</div>
      <button className="btn btn-sm btn-outline" onClick={refresh}>🔄 Retry Location</button>
    </div>
  );
  if (!location) return null;
  const { withinZone, distance, accuracy } = location;
  return (
    <div style={{ padding:'0.85rem 1rem', background: withinZone ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)', border:`1px solid ${withinZone ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`, borderRadius:'8px' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
          <span style={{ fontSize:'1.1rem' }}>{withinZone ? '✅' : '🚫'}</span>
          <span style={{ fontWeight:600, color: withinZone ? 'var(--accent-green)' : 'var(--accent-red)', fontSize:'0.9rem' }}>
            {withinZone ? 'Inside Campus — Attendance Allowed' : 'Outside Campus — Attendance Blocked'}
          </span>
        </div>
        <button className="btn btn-sm btn-outline" onClick={refresh} style={{ fontSize:'0.72rem', padding:'0.25rem 0.5rem' }}>🔄</button>
      </div>
      <div style={{ marginTop:'0.4rem', color:'var(--text-muted)', fontSize:'0.78rem' }}>
        📍 {distance}m from Sri Eshwar College of Engineering &nbsp;•&nbsp; GPS ±{accuracy}m
      </div>
      {!withinZone && (
        <div style={{ marginTop:'0.4rem', color:'#fca5a5', fontSize:'0.78rem' }}>
          You are {distance - ALLOWED_RADIUS}m outside the allowed 300m radius. Move closer to campus.
        </div>
      )}
    </div>
  );
}

// ── Mark Attendance ──────────────────────────────────────────
function MarkAttendance() {
  const [activeCodes, setActiveCodes] = useState([]);
  const [codesLoading, setCodesLoading] = useState(true);
  const [marking, setMarking] = useState(null);
  const [messages, setMessages] = useState({});
  const pollRef = useRef(null);
  const { location, geoError, geoLoading, refresh } = useGeolocation();

  const fetchActiveCodes = useCallback(async () => {
    try {
      const res = await axios.get('/api/attendance/active-student');
      setActiveCodes(res.data);
    } catch { setActiveCodes([]); }
    finally { setCodesLoading(false); }
  }, []);

  useEffect(() => {
    fetchActiveCodes();
    pollRef.current = setInterval(fetchActiveCodes, 8000);
    return () => clearInterval(pollRef.current);
  }, [fetchActiveCodes]);

  const handleMark = async (code) => {
    if (!location) return;
    setMarking(code);
    setMessages(m => ({ ...m, [code]: null }));
    try {
      const res = await axios.post('/api/attendance/mark', { code, latitude: location.latitude, longitude: location.longitude });
      setMessages(m => ({ ...m, [code]: { type: 'success', text: res.data.message } }));
      fetchActiveCodes();
    } catch (err) {
      setMessages(m => ({ ...m, [code]: { type: 'error', text: err.response?.data?.message || 'Failed' } }));
    } finally { setMarking(null); }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Mark Attendance</h1>
        <p>Active codes from your instructor appear here automatically — no need to type them.</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <LocationStatus location={location} geoError={geoError} geoLoading={geoLoading} refresh={refresh} />
      </div>

      {codesLoading ? (
        <div style={{ textAlign:'center', padding:'3rem', color:'var(--text-muted)' }}>
          <div className="spinner" style={{ margin:'0 auto 1rem' }}></div>
          Looking for active codes...
        </div>
      ) : activeCodes.length === 0 ? (
        <div className="card" style={{ textAlign:'center', padding:'3rem' }}>
          <div style={{ fontSize:'3rem', marginBottom:'1rem' }}>⏳</div>
          <div style={{ fontWeight:600, color:'var(--text-primary)', marginBottom:'0.5rem' }}>No Active Codes Right Now</div>
          <p style={{ color:'var(--text-muted)', fontSize:'0.875rem', maxWidth:'360px', margin:'0 auto' }}>
            When your instructor generates a code, it will appear here automatically. This page refreshes every 8 seconds.
          </p>
          <div style={{ marginTop:'1.5rem', display:'flex', justifyContent:'center', gap:'0.4rem' }}>
            {[0,1,2].map(i => <div key={i} className="pulse" style={{ width:8, height:8, borderRadius:'50%', background:'var(--accent-blue)', animationDelay:`${i*0.3}s` }} />)}
          </div>
        </div>
      ) : activeCodes.map(item => (
        <div key={item.code} className="card" style={{ marginBottom:'1.25rem', borderColor: item.alreadyUsed ? 'rgba(16,185,129,0.4)' : 'rgba(59,130,246,0.35)', position:'relative', overflow:'hidden' }}>
          <div style={{ position:'absolute', top:0, left:0, right:0, height:3, background: item.alreadyUsed ? 'linear-gradient(90deg,#10b981,#34d399)' : 'linear-gradient(90deg,#3b82f6,#06b6d4)' }} />
          <div style={{ display:'flex', gap:'1.5rem', alignItems:'center', flexWrap:'wrap' }}>
            <div style={{ flex:1, minWidth:220 }}>
              <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:'0.5rem' }}>
                📚 {item.subject} &nbsp;•&nbsp; {item.period}
              </div>
              <div style={{ fontFamily:'var(--font-mono)', fontSize:'3rem', fontWeight:800, letterSpacing:'0.3em', color:'var(--accent-cyan)', textShadow:'0 0 24px rgba(6,182,212,0.4)', lineHeight:1, marginBottom:'0.5rem' }}>
                {item.code}
              </div>
              <div style={{ fontSize:'0.78rem', color:'var(--text-muted)' }}>Live code — visible to all enrolled students</div>
              {messages[item.code] && (
                <div className={`alert alert-${messages[item.code].type === 'success' ? 'success' : 'error'}`} style={{ marginTop:'0.75rem', marginBottom:0 }}>
                  {messages[item.code].text}
                </div>
              )}
            </div>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'1rem' }}>
              <CountdownTimer expiresAt={item.expiresAt} />
              {item.alreadyUsed ? (
                <div style={{ padding:'0.6rem 1.5rem', borderRadius:'8px', background:'rgba(16,185,129,0.15)', border:'1px solid rgba(16,185,129,0.3)', color:'var(--accent-green)', fontWeight:600 }}>
                  ✅ Attendance Marked
                </div>
              ) : (
                <button className="btn btn-primary" style={{ minWidth:160 }}
                  disabled={marking === item.code || geoLoading || !!geoError || !location?.withinZone}
                  onClick={() => handleMark(item.code)}>
                  {marking === item.code ? '⏳ Marking...' :
                    geoLoading ? '📍 Locating...' :
                    geoError ? '📍 Enable Location' :
                    !location?.withinZone ? '🚫 Outside Campus' :
                    '✍️ Mark Present'}
                </button>
              )}
            </div>
          </div>
        </div>
      ))}

      <div className="card" style={{ marginTop:'1.5rem', background:'rgba(59,130,246,0.03)', borderColor:'rgba(59,130,246,0.12)' }}>
        <div className="card-title" style={{ fontSize:'0.875rem' }}>ℹ️ Attendance Rules</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:'0.75rem' }}>
          {[
            { icon:'📡', title:'Auto-visible', desc:'Codes appear instantly when instructor generates them' },
            { icon:'📍', title:'Campus only', desc:'Must be within 300m of Sri Eshwar College campus' },
            { icon:'⏱️', title:'5-min window', desc:'Each code expires after exactly 5 minutes' },
            { icon:'🔒', title:'Anti-proxy', desc:'One mark per student per session — no duplicates' },
          ].map(f => (
            <div key={f.title} style={{ padding:'0.75rem', background:'var(--bg-secondary)', borderRadius:'8px' }}>
              <div style={{ fontSize:'1.3rem', marginBottom:'0.3rem' }}>{f.icon}</div>
              <div style={{ fontWeight:600, fontSize:'0.82rem', color:'var(--text-primary)', marginBottom:'0.2rem' }}>{f.title}</div>
              <div style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── History Tab ──────────────────────────────────────────────
function AttendanceHistory() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    axios.get('/api/attendance/my').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  const { records = [], stats = {} } = data || {};
  const filtered = filter === 'all' ? records : records.filter(r => r.status === filter);

  return (
    <div className="fade-in">
      <div className="page-header"><h1>My Attendance</h1><p>Track your history and performance at SECE.</p></div>
      {(stats.percentage || 0) < 75 && (
        <div className="alert alert-warning" style={{ marginBottom:'1.5rem' }}>
          🚨 <strong>Low Attendance!</strong> Your attendance is {stats.percentage}%, below the 75% minimum.
        </div>
      )}
      <div className="stats-grid">
        {[
          { label:'Total Classes', value:stats.total||0, color:'blue', icon:'📅' },
          { label:'Present', value:stats.present||0, color:'green', icon:'✅' },
          { label:'Absent', value:stats.absent||0, color:'red', icon:'❌' },
          { label:'Leave', value:stats.leave||0, color:'amber', icon:'🏖️' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="card" style={{ marginBottom:'1.5rem' }}>
        <div className="card-title">📊 Attendance Percentage</div>
        <AttendanceBar percentage={stats.percentage||0} />
      </div>
      <div className="card">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1rem', flexWrap:'wrap', gap:'0.5rem' }}>
          <div className="card-title" style={{ marginBottom:0 }}>📋 Records</div>
          <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
            {['all','present','absent','leave'].map(f => (
              <button key={f} onClick={() => setFilter(f)} className={`btn btn-sm ${filter===f?'btn-primary':'btn-outline'}`}>
                {f.charAt(0).toUpperCase()+f.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Date</th><th>Subject</th><th>Period</th><th>Status</th><th>Location</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign:'center', color:'var(--text-muted)', padding:'2rem' }}>No records</td></tr>
              ) : filtered.map(r => (
                <tr key={r._id}>
                  <td style={{ fontFamily:'var(--font-mono)', fontSize:'0.78rem' }}>{new Date(r.date).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</td>
                  <td style={{ fontWeight:500, color:'var(--text-primary)' }}>{r.subject}</td>
                  <td style={{ fontSize:'0.8rem' }}>{r.period||'—'}</td>
                  <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                  <td style={{ fontSize:'0.75rem', color:'var(--text-muted)' }}>{r.location?.distance!=null ? `📍 ${r.location.distance}m` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Leave Tab ────────────────────────────────────────────────
function LeaveManagement() {
  const [leaves, setLeaves] = useState([]);
  const [form, setForm] = useState({ reason:'', fromDate:'', toDate:'', subject:'' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const fetchLeaves = useCallback(() => { axios.get('/api/leave/my').then(r => setLeaves(r.data)); }, []);
  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);
  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setMessage(null);
    try {
      await axios.post('/api/leave/request', form);
      setMessage({ type:'success', text:'✅ Leave request submitted!' });
      setForm({ reason:'', fromDate:'', toDate:'', subject:'' });
      fetchLeaves();
    } catch (err) {
      setMessage({ type:'error', text: err.response?.data?.message || 'Failed' });
    } finally { setLoading(false); }
  };
  return (
    <div className="fade-in">
      <div className="page-header"><h1>Leave Management</h1><p>Submit and track your leave requests.</p></div>
      <div className="grid-2" style={{ alignItems:'start' }}>
        <div className="card">
          <div className="card-title">📝 Request Leave</div>
          {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group"><label>Subject</label><input type="text" placeholder="e.g. DBMS" value={form.subject} onChange={e => setForm({...form,subject:e.target.value})} /></div>
            <div className="form-row">
              <div className="form-group"><label>From</label><input type="date" required value={form.fromDate} onChange={e => setForm({...form,fromDate:e.target.value})} /></div>
              <div className="form-group"><label>To</label><input type="date" required value={form.toDate} onChange={e => setForm({...form,toDate:e.target.value})} /></div>
            </div>
            <div className="form-group"><label>Reason</label><textarea required value={form.reason} onChange={e => setForm({...form,reason:e.target.value})} placeholder="Reason for leave..." /></div>
            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>{loading ? '⏳ Submitting...' : '📤 Submit'}</button>
          </form>
        </div>
        <div className="card">
          <div className="card-title">📋 My Requests</div>
          {leaves.length === 0 ? <p style={{ color:'var(--text-muted)', textAlign:'center', padding:'2rem' }}>No requests yet</p>
            : leaves.map(l => (
            <div key={l._id} style={{ padding:'1rem', borderRadius:'8px', background:'var(--bg-secondary)', border:'1px solid var(--border)', marginBottom:'0.75rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'0.3rem' }}>
                <span style={{ fontWeight:600, fontSize:'0.875rem', color:'var(--text-primary)' }}>{l.subject||'General Leave'}</span>
                <span className={`badge badge-${l.status}`}>{l.status}</span>
              </div>
              <div style={{ fontSize:'0.78rem', color:'var(--text-secondary)' }}>📅 {new Date(l.fromDate).toLocaleDateString()} → {new Date(l.toDate).toLocaleDateString()}</div>
              <div style={{ fontSize:'0.78rem', color:'var(--text-muted)', marginTop:'0.3rem' }}>{l.reason}</div>
              {l.adminComment && <div style={{ marginTop:'0.5rem', padding:'0.4rem 0.75rem', background:'var(--bg-card)', borderRadius:'6px', fontSize:'0.78rem', color:'var(--accent-cyan)' }}>💬 {l.adminComment}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Rankings ─────────────────────────────────────────────────
function Rankings() {
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(true);
  const medals = ['🥇','🥈','🥉'];
  useEffect(() => { axios.get('/api/attendance/ranking').then(r => setRankings(r.data)).finally(() => setLoading(false)); }, []);
  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;
  return (
    <div className="fade-in">
      <div className="page-header"><h1>Attendance Rankings</h1><p>SECE student leaderboard based on attendance percentage.</p></div>
      <div className="card">
        <div className="card-title">🏆 Leaderboard</div>
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Rank</th><th>Student</th><th>Roll No.</th><th>Dept</th><th>Present/Total</th><th>Attendance %</th></tr></thead>
            <tbody>
              {rankings.map(r => (
                <tr key={r.student.id}>
                  <td><span style={{ fontFamily:'var(--font-mono)', fontWeight:700 }} className={r.rank<=3?`rank-${r.rank}`:''}>{r.rank<=3?medals[r.rank-1]:`#${r.rank}`}</span></td>
                  <td style={{ fontWeight:500, color:'var(--text-primary)' }}>{r.student.name}</td>
                  <td style={{ fontFamily:'var(--font-mono)', fontSize:'0.78rem' }}>{r.student.rollNumber||'—'}</td>
                  <td>{r.student.department||'—'}</td>
                  <td style={{ fontFamily:'var(--font-mono)', fontSize:'0.8rem' }}>{r.present}/{r.total}</td>
                  <td>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
                      <div style={{ flex:1, minWidth:70 }}><AttendanceBar percentage={r.percentage} showLabel={false} height={5} /></div>
                      <span style={{ fontFamily:'var(--font-mono)', fontWeight:700, fontSize:'0.82rem', color: r.percentage>=75?'var(--accent-green)':r.percentage>=50?'var(--accent-amber)':'var(--accent-red)' }}>{r.percentage}%</span>
                    </div>
                  </td>
                </tr>
              ))}
              {rankings.length === 0 && <tr><td colSpan={6} style={{ textAlign:'center', color:'var(--text-muted)', padding:'2rem' }}>No data yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard shell ──────────────────────────────────────────
export default function StudentDashboard() {
  const [activeTab, setActiveTab] = useState('mark');
  const navItems = [
    { label:'Attendance', items:[
      { id:'mark', icon:'✍️', label:'Mark Attendance' },
      { id:'history', icon:'📋', label:'My History' },
      { id:'ranking', icon:'🏆', label:'Rankings' },
    ]},
    { label:'Requests', items:[
      { id:'leave', icon:'🏖️', label:'Leave Requests' },
    ]}
  ];
  const tabs = { mark:<MarkAttendance/>, history:<AttendanceHistory/>, ranking:<Rankings/>, leave:<LeaveManagement/> };
  return (
    <div className="dashboard">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} navItems={navItems} />
      <main className="main-content">{tabs[activeTab]}</main>
    </div>
  );
}
