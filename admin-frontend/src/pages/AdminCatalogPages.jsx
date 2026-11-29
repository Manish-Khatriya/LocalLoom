import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import { AdminLayout, StatusBadge } from '../components/AdminLayout';

export function AdminServicesPage() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ categoryId: '', name: '', shortDescription: '', basePrice: '', durationMinutes: 60, popular: false, active: true });

  const load = () => {
    api.get('/admin/services').then((r) => setServices(r.data.data?.content || []));
    api.get('/admin/categories').then((r) => {
      const cats = r.data.data || [];
      setCategories(cats);
      if (cats.length && !form.categoryId) setForm((f) => ({ ...f, categoryId: cats[0].id }));
    });
  };
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await api.post('/admin/services', { ...form, categoryId: Number(form.categoryId), basePrice: Number(form.basePrice) });
    setForm({ categoryId: categories[0]?.id || '', name: '', shortDescription: '', basePrice: '', durationMinutes: 60, popular: false, active: true });
    load();
  };

  return (
    <AdminLayout title="Service Management" subtitle="Add and manage marketplace services">
      <div className="grid-2" style={{ alignItems: 'start', gridTemplateColumns: '1.5fr 0.85fr' }}>
        <div className="card card-pad table-wrap">
          <table>
            <thead><tr><th>Service</th><th>Category</th><th>Price</th><th>Status</th></tr></thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.categoryName}</td>
                  <td>₹{s.basePrice}</td>
                  <td><StatusBadge status={s.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={create} className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Add New Service</h3>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="form-control" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Service Name</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Short Description</label>
            <input className="form-control" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Base Price (INR)</label>
            <input type="number" className="form-control" required value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%' }}>Create Service</button>
        </form>
      </div>
    </AdminLayout>
  );
}

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', iconName: 'Wrench', displayOrder: 0, active: true });
  const load = () => api.get('/admin/categories').then((r) => setCategories(r.data.data || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await api.post('/admin/categories', form);
    setForm({ name: '', description: '', iconName: 'Wrench', displayOrder: 0, active: true });
    load();
  };

  return (
    <AdminLayout title="Category Management" subtitle="Manage service categories">
      <div className="grid-2" style={{ alignItems: 'start', gridTemplateColumns: '1.4fr 0.85fr' }}>
        <div className="card card-pad table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Slug</th><th>Status</th></tr></thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.slug}</td>
                  <td><StatusBadge status={c.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={create} className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Add Category</h3>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%' }}>Create Category</button>
        </form>
      </div>
    </AdminLayout>
  );
}

export function AdminProvidersPage() {
  const [providers, setProviders] = useState([]);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', city: 'Mumbai', experienceYears: 3, available: true, verified: true });
  const load = () => api.get('/admin/providers').then((r) => setProviders(r.data.data?.content || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await api.post('/admin/providers', form);
    setForm({ fullName: '', email: '', phone: '', city: 'Mumbai', experienceYears: 3, available: true, verified: true });
    load();
  };

  return (
    <AdminLayout title="Provider Management" subtitle="Verified service professionals and availability">
      <div className="grid-2" style={{ alignItems: 'start', gridTemplateColumns: '1.5fr 0.85fr' }}>
        <div className="card card-pad table-wrap">
          <table>
            <thead><tr><th>Name</th><th>City</th><th>Rating</th><th>Jobs</th><th>Available</th><th></th></tr></thead>
            <tbody>
              {providers.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.fullName}</strong><br /><span style={{ fontSize: 12, color: '#64748B' }}>{p.email}</span></td>
                  <td>{p.city}</td>
                  <td>★ {p.averageRating}</td>
                  <td>{p.completedJobs}</td>
                  <td><StatusBadge status={p.available ? 'ACTIVE' : 'INACTIVE'} /></td>
                  <td><Link to={`/providers/${p.id}`} className="btn btn-outline btn-sm">Details</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={create} className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Add Provider</h3>
          <div className="form-group"><label className="form-label">Full Name</label><input className="form-control" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Phone</label><input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">City</label><input className="form-control" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <button className="btn btn-primary" style={{ width: '100%' }}>Add Provider</button>
        </form>
      </div>
    </AdminLayout>
  );
}

export function AdminProviderDetailsPage() {
  const { id } = useParams();
  const [provider, setProvider] = useState(null);
  useEffect(() => { api.get(`/admin/providers/${id}`).then((r) => setProvider(r.data.data)); }, [id]);

  return (
    <AdminLayout title={provider ? provider.fullName : 'Provider Details'}>
      {provider && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card card-pad">
            <h3 style={{ marginBottom: 10 }}>Profile</h3>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Email:</strong> {provider.email}</p>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Phone:</strong> {provider.phone}</p>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>City:</strong> {provider.city}</p>
            <p style={{ fontSize: 14 }}><strong>Completed Jobs:</strong> {provider.completedJobs} • ★ {provider.averageRating}</p>
          </div>
          <div className="card card-pad">
            <h3 style={{ marginBottom: 10 }}>Assigned Bookings ({provider.assignedBookings?.length || 0})</h3>
            {(provider.assignedBookings || []).map((b) => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: 13 }}>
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

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const load = () => api.get('/admin/reviews').then((r) => setReviews(r.data.data?.content || []));
  useEffect(() => { load(); }, []);

  const toggle = async (r) => {
    await api.patch(`/admin/reviews/${r.id}/visibility`, { visible: !r.visible });
    load();
  };

  return (
    <AdminLayout title="Reviews Management" subtitle="Moderate customer ratings and feedback">
      <div className="card card-pad table-wrap">
        <table>
          <thead><tr><th>Service</th><th>Customer</th><th>Rating</th><th>Comment</th><th>Visible</th><th>Action</th></tr></thead>
          <tbody>
            {reviews.map((r) => (
              <tr key={r.id}>
                <td>{r.serviceName}</td>
                <td>{r.customerName}</td>
                <td style={{ color: '#F59E0B', fontWeight: 700 }}>{'★'.repeat(r.rating)}</td>
                <td>{r.comment}</td>
                <td><StatusBadge status={r.visible ? 'ACTIVE' : 'INACTIVE'} /></td>
                <td><button onClick={() => toggle(r)} className="btn btn-outline btn-sm">{r.visible ? 'Hide' : 'Show'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

export function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({ code: '', description: '', discountType: 'FIXED', discountValue: '', minOrderAmount: 0, active: true });
  const load = () => api.get('/admin/coupons').then((r) => setCoupons(r.data.data || []));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await api.post('/admin/coupons', { ...form, discountValue: Number(form.discountValue), minOrderAmount: Number(form.minOrderAmount || 0) });
    setForm({ code: '', description: '', discountType: 'FIXED', discountValue: '', minOrderAmount: 0, active: true });
    load();
  };

  return (
    <AdminLayout title="Coupon Management" subtitle="Create and manage promotional discount codes">
      <div className="grid-2" style={{ alignItems: 'start', gridTemplateColumns: '1.4fr 0.85fr' }}>
        <div className="card card-pad table-wrap">
          <table>
            <thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Used</th><th>Status</th></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.code}</strong></td>
                  <td>{c.discountType}</td>
                  <td>{c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `₹${c.discountValue}`}</td>
                  <td>{c.usedCount}</td>
                  <td><StatusBadge status={c.active ? 'ACTIVE' : 'INACTIVE'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={create} className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Create Coupon</h3>
          <div className="form-group"><label className="form-label">Code</label><input className="form-control" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="e.g. FESTIVE200" /></div>
          <div className="form-group"><label className="form-label">Type</label>
            <select className="form-control" value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
              <option value="FIXED">FIXED (INR)</option>
              <option value="PERCENTAGE">PERCENTAGE (%)</option>
            </select>
          </div>
          <div className="form-group"><label className="form-label">Value</label><input type="number" className="form-control" required value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Min Order Amount</label><input type="number" className="form-control" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} /></div>
          <button className="btn btn-primary" style={{ width: '100%' }}>Create Coupon</button>
        </form>
      </div>
    </AdminLayout>
  );
}

export function AdminNotificationsPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: '', message: '' });
  const load = () => api.get('/admin/notifications').then((r) => setItems(r.data.data?.content || []));
  useEffect(() => { load(); }, []);

  const broadcast = async (e) => {
    e.preventDefault();
    await api.post('/admin/notifications/broadcast', form);
    setForm({ title: '', message: '' });
    load();
  };

  return (
    <AdminLayout title="Notification Management" subtitle="Send platform announcements to users">
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={broadcast} className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Broadcast Announcement</h3>
          <div className="form-group"><label className="form-label">Title</label><input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Message</label><textarea rows={3} className="form-control" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
          <button className="btn btn-primary">Send to All Users</button>
        </form>
        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Recent Notifications</h3>
          {items.slice(0, 10).map((n) => (
            <div key={n.id} style={{ padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: 13 }}>
              <strong>{n.title}</strong>
              <p style={{ color: '#475569' }}>{n.message}</p>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [q, setQ] = useState('');
  const load = (query = q) => api.get('/admin/audit-logs', { params: { q: query || undefined } }).then((r) => setLogs(r.data.data?.content || []));
  useEffect(() => { load(''); }, []);

  return (
    <AdminLayout title="Audit Logs" subtitle="Security and operational audit trail">
      <div className="card card-pad">
        <form onSubmit={(e) => { e.preventDefault(); load(q); }} style={{ display: 'flex', gap: 10, marginBottom: 16, maxWidth: 400 }}>
          <input className="form-control" placeholder="Filter by action, actor or entity..." value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-primary">Search</button>
        </form>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td style={{ fontSize: 12 }}>{new Date(l.createdAt).toLocaleString()}</td>
                  <td>{l.actorEmail}</td>
                  <td><strong>{l.action}</strong></td>
                  <td>{l.entityType} #{l.entityId}</td>
                  <td>{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState([]);
  const [values, setValues] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then((r) => {
      const list = r.data.data || [];
      setSettings(list);
      const map = {};
      list.forEach((s) => { map[s.settingKey] = s.settingValue; });
      setValues(map);
    });
  }, []);

  const save = async (e) => {
    e.preventDefault();
    await api.put('/admin/settings', values);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <AdminLayout title="Admin Settings" subtitle="Configure cancellation policies and marketplace parameters">
      <form onSubmit={save} className="card card-pad" style={{ maxWidth: 700 }}>
        {settings.map((s) => (
          <div className="form-group" key={s.settingKey}>
            <label className="form-label">{s.settingKey}</label>
            <input
              className="form-control"
              value={values[s.settingKey] || ''}
              onChange={(e) => setValues({ ...values, [s.settingKey]: e.target.value })}
            />
            {s.description && <span style={{ fontSize: 11.5, color: '#64748B' }}>{s.description}</span>}
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-primary">Save Settings</button>
          {saved && <span style={{ fontSize: 13, color: '#16A34A', fontWeight: 600 }}>Settings saved!</span>}
        </div>
      </form>
    </AdminLayout>
  );
}
