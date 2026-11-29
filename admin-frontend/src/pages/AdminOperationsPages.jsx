import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { API_BASE } from '../api/client';
import { AdminLayout, StatusBadge } from '../components/AdminLayout';

const ALL_STATUSES = [
  'PENDING_PAYMENT', 'CONFIRMED', 'PROVIDER_ASSIGNED', 'ACCEPTED',
  'ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED'
];

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const load = () => {
    api.get('/admin/bookings', {
      params: { status: status || undefined, q: q || undefined, fromDate: fromDate || undefined, toDate: toDate || undefined, size: 30 },
    }).then((r) => setBookings(r.data.data?.content || []));
  };
  useEffect(() => { load(); }, [status, fromDate, toDate]);

  return (
    <AdminLayout title="Manage Bookings" subtitle="Search, filter, assign providers and update booking statuses">
      {/* Matches Screen 10 */}
      <div className="card card-pad">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <input className="form-control" style={{ maxWidth: 260 }} placeholder="Search Booking ID or Customer..." value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="form-control" style={{ maxWidth: 190 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Status</option>
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
          <input type="date" className="form-control" style={{ maxWidth: 155 }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input type="date" className="form-control" style={{ maxWidth: 155 }} value={toDate} onChange={(e) => setToDate(e.target.value)} />
          <button className="btn btn-primary">Filter</button>
        </form>

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Booking ID</th><th>Customer</th><th>Service</th><th>Date &amp; Time</th><th>Provider</th><th>Status</th><th>Amount</th><th>Action</th></tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td><strong>#{b.bookingCode}</strong></td>
                  <td>{b.customerName}</td>
                  <td>{b.serviceName}</td>
                  <td>{b.appointmentDate}<br /><span style={{ fontSize: 11.5, color: '#64748B' }}>{b.timeSlot}</span></td>
                  <td>{b.provider?.fullName || <span style={{ color: '#94A3B8' }}>Unassigned</span>}</td>
                  <td><StatusBadge status={b.status} /></td>
                  <td><strong>₹{b.totalAmount}</strong></td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <Link to={`/bookings/${b.id}`} className="btn btn-outline btn-sm">View</Link>
                    {b.status === 'CONFIRMED' && <Link to={`/bookings/${b.id}/assign`} className="btn btn-primary btn-sm">Assign</Link>}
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

export function AdminBookingDetailsPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [remarks, setRemarks] = useState('');

  const load = () => api.get(`/admin/bookings/${id}`).then((r) => {
    setBooking(r.data.data);
    setNewStatus(r.data.data.status);
  });
  useEffect(() => { load(); }, [id]);

  const updateStatus = async (e) => {
    e.preventDefault();
    await api.patch(`/admin/bookings/${id}/status`, { status: newStatus, remarks });
    setRemarks('');
    load();
  };

  return (
    <AdminLayout title={booking ? `Booking #${booking.bookingCode}` : 'Booking Details'}>
      {booking && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card card-pad">
            <h3 style={{ marginBottom: 12 }}>Service &amp; Customer</h3>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Service:</strong> {booking.serviceName}</p>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Customer:</strong> {booking.customerName} ({booking.customerEmail})</p>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Phone:</strong> {booking.contactPhone}</p>
            <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Schedule:</strong> {booking.appointmentDate} • {booking.timeSlot}</p>
            <p style={{ fontSize: 14, marginBottom: 12 }}><strong>Address:</strong> {booking.serviceAddress}</p>
            <p style={{ fontSize: 14, marginBottom: 14 }}><strong>Assigned Provider:</strong> {booking.provider ? booking.provider.fullName : 'Not assigned yet'}</p>
            <Link to={`/bookings/${id}/assign`} className="btn btn-primary btn-sm">Assign / Change Provider</Link>
          </div>

          <form onSubmit={updateStatus} className="card card-pad">
            <h3 style={{ marginBottom: 12 }}>Update Workflow Status</h3>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                {ALL_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Remarks</label>
              <input className="form-control" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional status update note" />
            </div>
            <button className="btn btn-primary">Update Status</button>

            <h4 style={{ marginTop: 22, marginBottom: 10 }}>Status History</h4>
            {(booking.history || []).map((h, i) => (
              <div key={i} style={{ fontSize: 12.5, padding: '6px 0', borderBottom: '1px solid #F1F5F9' }}>
                <strong>{h.status}</strong> — {h.remarks} <span style={{ color: '#94A3B8' }}>({h.changedBy})</span>
              </div>
            ))}
          </form>
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminProviderAssignmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [providers, setProviders] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/admin/bookings/${id}`).then((r) => {
      const b = r.data.data;
      setBooking(b);
      api.get('/admin/providers/available', { params: { date: b.appointmentDate, timeSlot: b.timeSlot } })
        .then((pr) => setProviders(pr.data.data || []));
    });
  }, [id]);

  const assign = async (providerId) => {
    setError('');
    try {
      await api.post(`/admin/bookings/${id}/assign-provider`, { providerId });
      navigate(`/bookings/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Assignment failed');
    }
  };

  return (
    <AdminLayout title="Provider Assignment" subtitle={booking ? `Booking #${booking.bookingCode} • ${booking.appointmentDate} (${booking.timeSlot})` : ''}>
      {error && <div style={{ background: '#FEE2E2', color: '#991B1B', padding: 12, borderRadius: 8, marginBottom: 14 }}>{error}</div>}
      <div className="card card-pad">
        <h3 style={{ marginBottom: 14 }}>Available Verified Providers for This Slot</h3>
        {providers.length === 0 ? (
          <p style={{ color: '#64748B' }}>No providers are free for this slot.</p>
        ) : (
          <table>
            <thead><tr><th>Provider</th><th>City</th><th>Experience</th><th>Rating</th><th>Action</th></tr></thead>
            <tbody>
              {providers.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.fullName}</strong><br /><span style={{ fontSize: 12, color: '#64748B' }}>{p.phone}</span></td>
                  <td>{p.city}</td>
                  <td>{p.experienceYears} yrs</td>
                  <td>★ {p.averageRating}</td>
                  <td><button onClick={() => assign(p.id)} className="btn btn-primary btn-sm">Assign Provider</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  useEffect(() => { api.get('/admin/payments').then((r) => setPayments(r.data.data?.content || [])); }, []);

  return (
    <AdminLayout title="Payment Management" subtitle="Razorpay orders, captured transactions and webhook status">
      <div className="card card-pad table-wrap">
        <table>
          <thead><tr><th>Booking</th><th>Customer</th><th>Order ID</th><th>Payment ID</th><th>Amount</th><th>Webhook</th><th>Status</th></tr></thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td>#{p.bookingCode}</td>
                <td>{p.customerName}</td>
                <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.razorpayOrderId}</td>
                <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.razorpayPaymentId || '—'}</td>
                <td><strong>₹{p.amount}</strong></td>
                <td>{p.webhookVerified ? 'Verified' : 'Pending'}</td>
                <td><StatusBadge status={p.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

export function AdminRefundsPage() {
  const [refunds, setRefunds] = useState([]);
  const [msg, setMsg] = useState('');
  const load = () => api.get('/admin/refunds').then((r) => setRefunds(r.data.data?.content || []));
  useEffect(() => { load(); }, []);

  const act = async (id, action) => {
    setMsg('');
    try {
      await api.post(`/admin/refunds/${id}/process`, { action, remarks: `Admin ${action.toLowerCase()}d refund` });
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Refund action failed');
    }
  };

  return (
    <AdminLayout title="Refund Management" subtitle="Review cancellation refund requests and process gateway refunds">
      {msg && <div style={{ background: '#FEF3C7', color: '#92400E', padding: 12, borderRadius: 8, marginBottom: 14, fontSize: 13 }}>{msg}</div>}
      <div className="card card-pad table-wrap">
        <table>
          <thead><tr><th>Booking</th><th>Customer</th><th>Amount</th><th>Status</th><th>Remarks</th><th>Actions</th></tr></thead>
          <tbody>
            {refunds.map((r) => (
              <tr key={r.id}>
                <td>#{r.bookingCode}</td>
                <td>{r.customerName}</td>
                <td><strong>₹{r.amount}</strong></td>
                <td><StatusBadge status={r.status} /></td>
                <td>{r.adminRemarks}</td>
                <td style={{ display: 'flex', gap: 6 }}>
                  {r.status === 'PENDING' && (
                    <>
                      <button onClick={() => act(r.id, 'APPROVE')} className="btn btn-primary btn-sm">Approve &amp; Refund</button>
                      <button onClick={() => act(r.id, 'REJECT')} className="btn btn-danger btn-sm">Reject</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

export function AdminInvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  useEffect(() => { api.get('/admin/invoices').then((r) => setInvoices(r.data.data?.content || [])); }, []);

  return (
    <AdminLayout title="Invoice Management" subtitle="Generated GST tax invoices">
      <div className="card card-pad table-wrap">
        <table>
          <thead><tr><th>Invoice No</th><th>Booking</th><th>Customer</th><th>Total</th><th>Payment Status</th><th>PDF</th></tr></thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td><strong>{inv.invoiceNumber}</strong></td>
                <td>#{inv.bookingCode}</td>
                <td>{inv.customerName}</td>
                <td>₹{inv.totalAmount}</td>
                <td><StatusBadge status={inv.paymentStatus} /></td>
                <td><a href={`${API_BASE}/invoices/${inv.id}/download`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">Download PDF</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
