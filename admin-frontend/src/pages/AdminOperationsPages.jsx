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
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="admin-filter-bar" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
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
                  <td>
                    <div className="table-actions">
                      <Link to={`/bookings/${b.id}`} className="btn btn-outline btn-sm">View</Link>
                      {b.status === 'CONFIRMED' && <Link to={`/bookings/${b.id}/assign`} className="btn btn-primary btn-sm">Assign</Link>}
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
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to={`/bookings/${id}/assign`} className="btn btn-primary btn-sm">Assign / Change Provider</Link>
              {booking.status === 'REFUND_PENDING' && (
                <Link to="/refunds" className="btn btn-accent btn-sm">Process Refund →</Link>
              )}
            </div>

            {booking.cancellation && (
              <div style={{ marginTop: 18, padding: 14, borderRadius: 10, background: '#FEF3C7', border: '1px solid #FDE68A', fontSize: 13 }}>
                <strong style={{ color: '#92400E', display: 'block', marginBottom: 6 }}>Cancellation &amp; Refund Summary</strong>
                <p style={{ marginBottom: 4 }}><strong>Reason:</strong> {booking.cancellation.reason}</p>
                <p style={{ marginBottom: 4 }}><strong>Policy:</strong> {booking.cancellation.policyApplied}</p>
                <p style={{ marginBottom: 4 }}><strong>Cancellation Fee:</strong> ₹{booking.cancellation.cancellationFee}</p>
                <p style={{ marginBottom: 8 }}><strong>Refundable Amount:</strong> ₹{booking.cancellation.refundableAmount}</p>
                <Link to="/refunds" className="btn btn-primary btn-sm">Open Refund Queue</Link>
              </div>
            )}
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
          <div className="table-wrap">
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
          </div>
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
  const [filter, setFilter] = useState('ALL');
  const [remarksMap, setRemarksMap] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const load = () => api.get('/admin/refunds', { params: { size: 50 } })
    .then((r) => setRefunds(r.data.data?.content || []));
  useEffect(() => { load(); }, []);

  const act = async (r, action) => {
    const label = action === 'APPROVE'
      ? `Approve & process Razorpay refund of ₹${r.amount} for booking #${r.bookingCode}?`
      : `Reject refund request for booking #${r.bookingCode}?`;
    if (!window.confirm(label)) return;

    setBusyId(r.id);
    setFeedback({ type: '', text: '' });
    try {
      const customNote = (remarksMap[r.id] || '').trim();
      await api.post(`/admin/refunds/${r.id}/process`, {
        action,
        remarks: customNote || (action === 'APPROVE' ? 'Approved and refunded via Razorpay' : 'Refund request rejected by admin'),
      });
      setFeedback({
        type: 'success',
        text: action === 'APPROVE'
          ? `Refund of ₹${r.amount} processed via Razorpay for #${r.bookingCode}!`
          : `Refund request rejected for #${r.bookingCode}.`,
      });
      load();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Refund action failed' });
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = refunds.filter((r) => r.status === 'PENDING').length;
  const processedCount = refunds.filter((r) => r.status === 'PROCESSED').length;
  const totalRefunded = refunds
    .filter((r) => r.status === 'PROCESSED')
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  const visible = filter === 'ALL' ? refunds : refunds.filter((r) => r.status === filter);

  return (
    <AdminLayout title="Refund Management" subtitle="Review cancelled bookings and process real Razorpay refunds">
      {/* Refund Summary KPIs */}
      <div className="grid-3" style={{ marginBottom: 18 }}>
        <div className="card card-pad">
          <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Pending Approval</span>
          <h2 style={{ fontSize: 26, marginTop: 4, color: '#D97706' }}>{pendingCount}</h2>
        </div>
        <div className="card card-pad">
          <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Processed Refunds</span>
          <h2 style={{ fontSize: 26, marginTop: 4, color: '#16A34A' }}>{processedCount}</h2>
        </div>
        <div className="card card-pad">
          <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Total Refunded</span>
          <h2 style={{ fontSize: 26, marginTop: 4 }}>₹{totalRefunded.toLocaleString()}</h2>
        </div>
      </div>

      {feedback.text && (
        <div style={{
          background: feedback.type === 'success' ? '#DCFCE7' : '#FEE2E2',
          color: feedback.type === 'success' ? '#166534' : '#991B1B',
          padding: '12px 14px', borderRadius: 9, marginBottom: 14, fontSize: 13.5, fontWeight: 500,
        }}>
          {feedback.text}
        </div>
      )}

      <div className="card card-pad">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {['ALL', 'PENDING', 'PROCESSED', 'REJECTED'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`btn btn-sm ${filter === tab ? 'btn-primary' : 'btn-outline'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 16px', color: '#64748B', fontSize: 14 }}>
            <strong style={{ display: 'block', color: '#142B4F', marginBottom: 6 }}>No refund requests found</strong>
            When a customer cancels a paid booking, the eligible refund automatically appears here for your approval.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Refund Amount</th>
                  <th>Gateway Ref</th>
                  <th>Status</th>
                  <th>Admin Remarks / Action</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link to={`/bookings/${r.bookingId}`} style={{ color: '#2563EB', fontWeight: 700 }}>
                        #{r.bookingCode}
                      </Link>
                    </td>
                    <td>{r.customerName}</td>
                    <td><strong>₹{r.amount}</strong></td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.razorpayRefundId || '—'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>
                      {r.status === 'PENDING' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 220 }}>
                          <input
                            className="form-control"
                            style={{ padding: '6px 10px', fontSize: 12.5 }}
                            placeholder="Optional remarks..."
                            value={remarksMap[r.id] || ''}
                            onChange={(e) => setRemarksMap({ ...remarksMap, [r.id]: e.target.value })}
                          />
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              disabled={busyId === r.id}
                              onClick={() => act(r, 'APPROVE')}
                              className="btn btn-primary btn-sm"
                            >
                              {busyId === r.id ? 'Processing...' : 'Approve & Refund'}
                            </button>
                            <button
                              disabled={busyId === r.id}
                              onClick={() => act(r, 'REJECT')}
                              className="btn btn-danger btn-sm"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span style={{ fontSize: 12.5, color: '#475569' }}>{r.adminRemarks || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
