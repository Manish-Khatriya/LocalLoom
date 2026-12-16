import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { Briefcase, CalendarCheck, Eye, EyeOff, IndianRupee, ShieldCheck, Users } from 'lucide-react';
import api from '../api/client';
import { useAdminAuth } from '../context/AuthContext';
import { AdminLayout, StatusBadge } from '../components/AdminLayout';

const PIE_COLORS = ['#2563EB', '#F59E0B', '#16A34A', '#142B4F', '#7C3AED', '#0EA5E9'];

export function AdminLoginPage() {
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@localservice.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Admin login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: '#F8FAFC' }}>
      <div className="card card-pad" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div style={{ width: 46, height: 46, borderRadius: 12, background: '#142B4F', color: '#fff', display: 'grid', placeItems: 'center', margin: '0 auto 10px' }}>
            <ShieldCheck size={24} />
          </div>
          <h1 style={{ fontSize: 22 }}>LocalService Admin</h1>
          <p style={{ fontSize: 13, color: '#64748B' }}>Sign in with an administrator account</p>
        </div>

        {error && <div style={{ background: '#FEE2E2', color: '#991B1B', padding: 10, borderRadius: 8, fontSize: 13, marginBottom: 14 }}>{error}</div>}

        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Admin Email</label>
            <input type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter admin email" />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                style={{ paddingRight: 42 }}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                  border: 'none', background: 'transparent', color: '#64748B', cursor: 'pointer',
                  display: 'grid', placeItems: 'center', padding: 4,
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button disabled={loading} className="btn btn-primary" style={{ width: '100%', padding: '11px 16px' }}>
            {loading ? 'Signing in...' : 'Sign In to Admin Panel'}
          </button>
        </form>
        <p style={{ fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 16 }}>
          Demo Admin: <strong>admin@localservice.com</strong> / <strong>Admin@123</strong>
        </p>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [range, setRange] = useState('6m');

  useEffect(() => {
    api.get('/admin/dashboard', { params: { range } })
      .then((r) => setData(r.data.data))
      .catch(() => {});
  }, [range]);

  return (
    <AdminLayout title="Admin Dashboard" subtitle="Real-time overview of your LocalService marketplace">
      {/* KPI Cards matching Screen 9 */}
      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="kpi-card">
          <div>
            <span style={{ fontSize: 12.5, color: '#64748B', fontWeight: 500 }}>Total Revenue</span>
            <h2 style={{ fontSize: 28, marginTop: 4 }}>₹{Number(data?.totalRevenue || 0).toLocaleString()}</h2>
            <span style={{ fontSize: 11.5, color: '#16A34A', fontWeight: 600 }}>Verified bookings revenue</span>
          </div>
          <div className="kpi-icon" style={{ background: '#DCFCE7', color: '#16A34A' }}><IndianRupee size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <span style={{ fontSize: 12.5, color: '#64748B', fontWeight: 500 }}>Total Bookings</span>
            <h2 style={{ fontSize: 28, marginTop: 4 }}>{data?.totalBookings ?? 0}</h2>
            <span style={{ fontSize: 11.5, color: '#64748B' }}>
              Done: {data?.completedBookings ?? 0} • Pending: {data?.pendingBookings ?? 0}
            </span>
          </div>
          <div className="kpi-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}><CalendarCheck size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <span style={{ fontSize: 12.5, color: '#64748B', fontWeight: 500 }}>Total Customers</span>
            <h2 style={{ fontSize: 28, marginTop: 4 }}>{data?.totalCustomers ?? 0}</h2>
            <span style={{ fontSize: 11.5, color: '#64748B' }}>Cancelled: {data?.cancelledBookings ?? 0}</span>
          </div>
          <div className="kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}><Users size={21} /></div>
        </div>
        <div className="kpi-card">
          <div>
            <span style={{ fontSize: 12.5, color: '#64748B', fontWeight: 500 }}>Active Providers</span>
            <h2 style={{ fontSize: 28, marginTop: 4 }}>{data?.totalProviders ?? 0}</h2>
            <span style={{ fontSize: 11.5, color: '#D97706', fontWeight: 600 }}>Pending Refunds: {data?.pendingRefunds ?? 0}</span>
          </div>
          <div className="kpi-icon" style={{ background: '#F1F5F9', color: '#142B4F' }}><Briefcase size={21} /></div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: 22 }}>
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: 16 }}>Revenue Overview</h3>
            <select
              className="form-control"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              style={{
                width: 'auto',
                padding: '5px 12px',
                fontSize: 12.5,
                fontWeight: 600,
                borderRadius: 999,
                background: '#DBEAFE',
                color: '#1E40AF',
                border: '1px solid #BFDBFE',
                cursor: 'pointer',
              }}
            >
              <option value="3d">Last 3 Days</option>
              <option value="7d">Last Week</option>
              <option value="30d">Last Month</option>
              <option value="6m">Last 6 Months</option>
              <option value="1y">Last Year</option>
            </select>
          </div>
          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <AreaChart data={data?.monthlyTrends || []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card card-pad">
          <h3 style={{ fontSize: 16, marginBottom: 14 }}>Bookings by Category</h3>
          {!data?.bookingsByCategory?.length ? (
            <p style={{ color: '#64748B', fontSize: 13, paddingTop: 70, textAlign: 'center' }}>No booking data yet — book a service to see live breakdown!</p>
          ) : (
            <div className="chart-pie-grid">
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={data.bookingsByCategory} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3}>
                      {data.bookingsByCategory.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {data.bookingsByCategory.map((c, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span style={{ flex: 1, color: '#475569' }}>{c.name}</span>
                    <strong>{c.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Bookings & Recent Activities */}
      <div className="grid-2">
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ fontSize: 16 }}>Recent Bookings</h3>
            <Link to="/bookings" style={{ fontSize: 13, color: '#2563EB', fontWeight: 600 }}>Manage All →</Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Customer</th><th>Service</th><th>Status</th></tr></thead>
              <tbody>
                {(data?.recentBookings || []).map((b) => (
                  <tr key={b.id}>
                    <td><Link to={`/bookings/${b.id}`} style={{ color: '#2563EB', fontWeight: 600 }}>#{b.bookingCode}</Link></td>
                    <td>{b.customerName}</td>
                    <td>{b.serviceName}</td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ fontSize: 16 }}>Recent Activities</h3>
            <Link to="/audit-logs" style={{ fontSize: 13, color: '#2563EB', fontWeight: 600 }}>Audit Logs →</Link>
          </div>
          {(data?.recentActivities || []).map((a) => (
            <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: 13 }}>
              <strong>{a.action}</strong> — <span style={{ color: '#475569' }}>{a.details}</span>
              <div style={{ fontSize: 11, color: '#94A3B8' }}>{a.actorEmail} • {new Date(a.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');

  const load = (query = q) => {
    api.get('/admin/users', { params: { q: query || undefined } }).then((r) => setUsers(r.data.data?.content || []));
  };
  useEffect(() => { load(''); }, []);

  const toggleActive = async (u) => {
    await api.patch(`/admin/users/${u.id}/status`, { active: !u.active });
    load();
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete customer "${u.fullName}" (${u.email})? This will permanently remove their account and booking history.`)) {
      return;
    }
    try {
      await api.delete(`/admin/users/${u.id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete customer');
    }
  };

  return (
    <AdminLayout title="User Management" subtitle="Registered customers and account status">
      <div className="card card-pad">
        <form onSubmit={(e) => { e.preventDefault(); load(q); }} style={{ display: 'flex', gap: 10, marginBottom: 16, maxWidth: 420, flexWrap: 'wrap' }}>
          <input className="form-control" style={{ flex: 1, minWidth: 180 }} placeholder="Search by name, email or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-primary">Search</button>
        </form>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Bookings</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.fullName}</strong></td>
                  <td>{u.email}</td>
                  <td>{u.phone || '—'}</td>
                  <td>{u.bookingCount}</td>
                  <td><StatusBadge status={u.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                  <td>
                    <div className="table-actions">
                      <Link to={`/users/${u.id}`} className="btn btn-outline btn-sm">Details</Link>
                      <button onClick={() => toggleActive(u)} className="btn btn-outline btn-sm">{u.active ? 'Suspend' : 'Activate'}</button>
                      <button onClick={() => deleteUser(u)} className="btn btn-danger btn-sm">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

export function AdminCustomerDetailsPage() {
  const { id } = useParams();
  const [info, setInfo] = useState(null);
  useEffect(() => { api.get(`/admin/users/${id}`).then((r) => setInfo(r.data.data)); }, [id]);

  return (
    <AdminLayout title="Customer Details" subtitle={info?.user?.email || ''}>
      {info && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card card-pad">
            <h3 style={{ marginBottom: 12 }}>{info.user.fullName}</h3>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Email:</strong> {info.user.email}</p>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Phone:</strong> {info.user.phone || '—'}</p>
            <p style={{ fontSize: 14 }}><strong>Status:</strong> <StatusBadge status={info.user.active ? 'ACTIVE' : 'INACTIVE'} /></p>
          </div>
          <div className="card card-pad">
            <h3 style={{ marginBottom: 12 }}>Booking History ({info.bookings.length})</h3>
            {info.bookings.map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: 13 }}>
                <Link to={`/bookings/${b.id}`} style={{ color: '#2563EB', fontWeight: 600 }}>#{b.bookingCode} — {b.serviceName}</Link>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminReportsPage() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/admin/dashboard').then((r) => setData(r.data.data)); }, []);

  return (
    <AdminLayout title="Reports & Analytics" subtitle="Service demand and monthly revenue performance">
      <div className="grid-2">
        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Popular Services</h3>
          <div className="table-wrap">
          <table>
            <thead><tr><th>Service</th><th>Bookings</th><th>Revenue</th></tr></thead>
            <tbody>
              {(data?.popularServices || []).map((s, i) => (
                <tr key={i}>
                  <td>{s.name}</td>
                  <td>{s.bookings}</td>
                  <td>₹{s.revenue}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Monthly Summary</h3>
          <div className="table-wrap">
          <table>
            <thead><tr><th>Month</th><th>Bookings</th><th>Revenue</th></tr></thead>
            <tbody>
              {(data?.monthlyTrends || []).map((m, i) => (
                <tr key={i}>
                  <td>{m.month}</td>
                  <td>{m.bookings}</td>
                  <td>₹{m.revenue}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
