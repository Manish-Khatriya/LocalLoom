import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight, Bell, Calendar, Check, CheckCircle2, Clock, Compass, Download,
  HelpCircle, MapPin, Phone, PlusCircle, Sparkles, Star, Trash2
} from 'lucide-react';
import api, { API_BASE } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout, StatusBadge } from '../components/Layout';

const TIME_SLOTS = ['09:00 AM - 11:00 AM', '11:00 AM - 01:00 PM', '02:00 PM - 04:00 PM', '04:00 PM - 06:00 PM'];

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [trackCode, setTrackCode] = useState('');
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    api.get('/bookings/dashboard').then((r) => setStats(r.data.data)).catch(() => {});
  }, []);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackCode.trim()) return;
    try {
      const { data } = await api.get(`/bookings/track/${encodeURIComponent(trackCode.trim())}`);
      navigate(`/bookings/${data.data.id}/track`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Booking code not found', 'error');
    }
  };

  return (
    <DashboardLayout>
      {/* Premium Welcome Banner */}
      <div className="dash-welcome-banner">
        <div>
          <span className="dash-welcome-pill">
            <Sparkles size={13} /> Customer Portal
          </span>
          <h1 style={{ color: '#fff', fontSize: 'clamp(22px, 3vw, 28px)', marginTop: 8, marginBottom: 4 }}>
            Welcome back, {user?.fullName?.split(' ')[0]}!
          </h1>
          <p style={{ color: '#CBD5E1', fontSize: 13.5 }}>
            Manage your bookings, track technicians live, and download GST invoices in one place.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/services" className="btn btn-accent">
            <PlusCircle size={16} /> Book a Service
          </Link>
          <Link to="/bookings" className="btn" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1px solid rgba(255,255,255,0.22)' }}>
            All Bookings
          </Link>
        </div>
      </div>

      {/* 4 Symmetric KPI Cards (4-col desktop, 2x2 mobile) */}
      <div className="kpi-grid" style={{ marginBottom: 22 }}>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}><Calendar size={20} /></div>
          <div>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Total Bookings</span>
            <h2 style={{ fontSize: 26, lineHeight: 1.15 }}>{stats?.totalBookings ?? 0}</h2>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#DCFCE7', color: '#16A34A' }}><CheckCircle2 size={20} /></div>
          <div>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Completed</span>
            <h2 style={{ fontSize: 26, lineHeight: 1.15, color: '#16A34A' }}>{stats?.completedBookings ?? 0}</h2>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}><Clock size={20} /></div>
          <div>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>Upcoming</span>
            <h2 style={{ fontSize: 26, lineHeight: 1.15, color: '#2563EB' }}>{stats?.upcomingBookings ?? 0}</h2>
          </div>
        </div>
        <Link to="/services" className="kpi-card" style={{ borderColor: '#DBEAFE', background: '#F8FAFF' }}>
          <div className="kpi-icon" style={{ background: '#2563EB', color: '#fff' }}><Sparkles size={20} /></div>
          <div>
            <span style={{ fontSize: 12, color: '#2563EB', fontWeight: 600 }}>Explore Catalog</span>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#142B4F', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
              Book Now <ArrowRight size={14} />
            </div>
          </div>
        </Link>
      </div>

      <div className="dash-split-grid">
        {/* Recent Bookings with Service Thumbnails */}
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 17 }}>Recent Bookings</h3>
              <span style={{ fontSize: 12.5, color: '#64748B' }}>Your latest service appointments</span>
            </div>
            <Link to="/bookings" style={{ fontSize: 13, color: '#2563EB', fontWeight: 600 }}>View All →</Link>
          </div>

          {!stats?.recentBookings?.length ? (
            <div style={{ textAlign: 'center', padding: '32px 16px', background: '#F8FAFC', borderRadius: 10, border: '1px dashed #CBD5E1' }}>
              <Calendar size={32} color="#94A3B8" style={{ marginBottom: 10 }} />
              <h4 style={{ marginBottom: 6 }}>No bookings yet</h4>
              <p style={{ color: '#64748B', fontSize: 13.5, marginBottom: 16 }}>
                Book a verified electrician, plumber, AC technician or home cleaner in 60 seconds.
              </p>
              <Link to="/services" className="btn btn-primary btn-sm">Browse Services</Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stats.recentBookings.map((b) => (
                <div key={b.id} className="dash-booking-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                    <img
                      src={b.serviceImage || 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=200&q=80'}
                      alt={b.serviceName}
                      className="dash-booking-thumb"
                    />
                    <div style={{ minWidth: 0 }}>
                      <Link to={`/bookings/${b.id}`} style={{ fontWeight: 700, fontSize: 14.5, color: '#142B4F', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {b.serviceName}
                      </Link>
                      <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                        #{b.bookingCode} • {b.appointmentDate}
                      </div>
                      <div style={{ marginTop: 6 }}>
                        <StatusBadge status={b.status} />
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                    <strong style={{ fontSize: 15, color: '#142B4F' }}>₹{b.totalAmount}</strong>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {b.status === 'PENDING_PAYMENT' ? (
                        <Link to={`/payment/${b.id}`} className="btn btn-accent btn-sm" style={{ padding: '5px 10px', fontSize: 12 }}>Pay</Link>
                      ) : (
                        <Link to={`/bookings/${b.id}/track`} className="btn btn-outline btn-sm" style={{ padding: '5px 10px', fontSize: 12 }}>Track</Link>
                      )}
                      <Link to={`/bookings/${b.id}`} className="btn btn-primary btn-sm" style={{ padding: '5px 10px', fontSize: 12 }}>View</Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Live Tracker + Quick Shortcuts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card card-pad">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div className="kpi-icon" style={{ width: 38, height: 38, background: '#EFF6FF', color: '#2563EB' }}>
                <Compass size={19} />
              </div>
              <div>
                <h3 style={{ fontSize: 16 }}>Track Your Booking</h3>
                <span style={{ fontSize: 12, color: '#64748B' }}>Live status &amp; technician info</span>
              </div>
            </div>
            <form onSubmit={handleTrack} style={{ marginTop: 12 }}>
              <input
                className="form-control"
                placeholder="Enter Booking ID (e.g. BK2026...)"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                style={{ marginBottom: 10 }}
              />
              <button className="btn btn-primary btn-block">Track Live Status</button>
            </form>
          </div>

          <div className="card card-pad">
            <h3 style={{ fontSize: 15.5, marginBottom: 12 }}>Quick Shortcuts</h3>
            <div className="dash-shortcuts-grid">
              <Link to="/addresses" className="dash-shortcut-tile">
                <MapPin size={18} color="#2563EB" />
                <span>Addresses</span>
              </Link>
              <Link to="/notifications" className="dash-shortcut-tile">
                <Bell size={18} color="#D97706" />
                <span>Alerts</span>
              </Link>
              <Link to="/reviews" className="dash-shortcut-tile">
                <Star size={18} color="#16A34A" />
                <span>My Reviews</span>
              </Link>
              <Link to="/contact" className="dash-shortcut-tile">
                <HelpCircle size={18} color="#142B4F" />
                <span>Support</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/bookings').then((r) => setBookings(r.data.data || [])).finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'ALL' ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <DashboardLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <h1 style={{ fontSize: 24 }}>My Bookings</h1>
        <select className="form-control" style={{ width: 200 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="PENDING_PAYMENT">Pending Payment</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PROVIDER_ASSIGNED">Provider Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 220 }} />
      ) : filtered.length === 0 ? (
        <div className="card card-pad" style={{ textAlign: 'center', padding: 40 }}>
          <h3>No bookings found</h3>
          <Link to="/services" className="btn btn-primary" style={{ marginTop: 14 }}>Browse Services</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.map((b) => (
            <div key={b.id} className="card card-pad" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <strong style={{ fontSize: 16 }}>{b.serviceName}</strong>
                  <StatusBadge status={b.status} />
                </div>
                <div style={{ fontSize: 13, color: '#64748B' }}>
                  #{b.bookingCode} • {b.appointmentDate} ({b.timeSlot}) • ₹{b.totalAmount}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {b.status === 'PENDING_PAYMENT' && <Link to={`/payment/${b.id}`} className="btn btn-accent btn-sm">Pay Now</Link>}
                <Link to={`/bookings/${b.id}/track`} className="btn btn-outline btn-sm">Track</Link>
                <Link to={`/bookings/${b.id}`} className="btn btn-primary btn-sm">Details</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function BookingDetailsPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [booking, setBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = () => api.get(`/bookings/${id}`).then((r) => setBooking(r.data.data)).catch(() => {});
  useEffect(() => { load(); }, [id]);

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/bookings/${id}/review`, { rating, comment });
      showToast('Thank you for your review!', 'success');
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit review', 'error');
    }
  };

  if (!booking) return <DashboardLayout><div className="skeleton" style={{ height: 300 }} /></DashboardLayout>;

  const canModify = ['PENDING_PAYMENT', 'CONFIRMED', 'PROVIDER_ASSIGNED', 'ACCEPTED'].includes(booking.status);

  return (
    <DashboardLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24 }}>Booking #{booking.bookingCode}</h1>
          <p style={{ fontSize: 13, color: '#64748B' }}>{booking.serviceName}</p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Appointment Info</h3>
          <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Date:</strong> {booking.appointmentDate}</p>
          <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Time Slot:</strong> {booking.timeSlot}</p>
          <p style={{ fontSize: 14, marginBottom: 6 }}><strong>Address:</strong> {booking.serviceAddress}</p>
          <p style={{ fontSize: 14 }}><strong>Notes:</strong> {booking.problemDescription || 'None'}</p>
        </div>
        <div className="card card-pad">
          <h3 style={{ marginBottom: 12 }}>Payment &amp; Pricing</h3>
          <p style={{ fontSize: 14, marginBottom: 6 }}>Base Price: ₹{booking.baseAmount}</p>
          <p style={{ fontSize: 14, marginBottom: 6 }}>GST: ₹{booking.taxAmount}</p>
          {Number(booking.discountAmount) > 0 && <p style={{ fontSize: 14, color: '#16A34A', marginBottom: 6 }}>Discount: -₹{booking.discountAmount}</p>}
          <p style={{ fontSize: 16, fontWeight: 800, marginTop: 8 }}>Total: ₹{booking.totalAmount}</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        {booking.status === 'PENDING_PAYMENT' && <Link to={`/payment/${booking.id}`} className="btn btn-accent">Complete Payment</Link>}
        <Link to={`/bookings/${booking.id}/track`} className="btn btn-primary">Live Tracking</Link>
        {['CONFIRMED', 'PROVIDER_ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status) && (
          <Link to={`/invoices/${booking.id}`} className="btn btn-outline"><Download size={15} /> Invoice</Link>
        )}
        {canModify && <Link to={`/bookings/${booking.id}/reschedule`} className="btn btn-outline">Reschedule</Link>}
        {canModify && <Link to={`/bookings/${booking.id}/cancel`} className="btn btn-danger">Cancel Booking</Link>}
      </div>

      {booking.status === 'COMPLETED' && !booking.review && (
        <form onSubmit={submitReview} className="card card-pad" style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 12 }}>Rate Your Service</h3>
          <div className="form-group">
            <label className="form-label">Rating (1–5)</label>
            <select className="form-control" style={{ width: 160 }} value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Review Comment</label>
            <textarea rows={3} className="form-control" required value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share your experience..." />
          </div>
          <button className="btn btn-primary">Submit Review</button>
        </form>
      )}
    </DashboardLayout>
  );
}

const TRACK_STEPS = [
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PROVIDER_ASSIGNED', label: 'Provider Assigned' },
  { key: 'ON_THE_WAY', label: 'On The Way' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'COMPLETED', label: 'Completed' },
];

export function BookingTrackingPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    api.get(`/bookings/${id}`).then((r) => setBooking(r.data.data)).catch(() => {});
  }, [id]);

  if (!booking) return <DashboardLayout><div className="skeleton" style={{ height: 300 }} /></DashboardLayout>;

  const statusOrder = ['PENDING_PAYMENT', 'CONFIRMED', 'PROVIDER_ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED'];
  const currentIdx = statusOrder.indexOf(booking.status);

  return (
    <DashboardLayout>
      {/* Matches Screen 6 */}
      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, textAlign: 'center', marginBottom: 4 }}>Track Your Booking</h1>
        <p style={{ fontSize: 13, color: '#64748B', textAlign: 'center' }}>Real-time updates for #{booking.bookingCode}</p>

        <div className="stepper">
          {TRACK_STEPS.map((st, idx) => {
            const stIdx = statusOrder.indexOf(st.key);
            const done = currentIdx >= stIdx && currentIdx > 0;
            const isCurrent = booking.status === st.key;
            return (
              <div key={st.key} className={`step-item ${done ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                <div className="step-dot">{done ? <Check size={16} /> : idx + 1}</div>
                <span style={{ fontSize: 12, fontWeight: 600, color: done ? '#142B4F' : '#94A3B8' }}>{st.label}</span>
              </div>
            );
          })}
        </div>

        <div style={{ background: '#F8FAFC', borderRadius: 10, padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3>{booking.serviceName}</h3>
            <p style={{ fontSize: 13, color: '#64748B' }}>{booking.appointmentDate} • {booking.timeSlot}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <strong style={{ fontSize: 18 }}>₹{booking.totalAmount}</strong>
            <div><StatusBadge status={booking.status} /></div>
          </div>
        </div>
      </div>

      {booking.provider && (
        <div className="card card-pad" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>ASSIGNED SERVICE PROVIDER</span>
            <h3 style={{ marginTop: 4 }}>{booking.provider.fullName}</h3>
            <p style={{ fontSize: 13, color: '#475569' }}>★ {booking.provider.averageRating} ({booking.provider.completedJobs}+ jobs)</p>
          </div>
          <a href={`tel:${booking.provider.phone}`} className="btn btn-outline"><Phone size={15} /> {booking.provider.phone}</a>
        </div>
      )}

      <div className="card card-pad">
        <h3 style={{ marginBottom: 14 }}>Status Timeline</h3>
        {(booking.history || []).map((h, i) => (
          <div key={i} style={{ display: 'flex', gap: 12, paddingBottom: 12, marginBottom: 12, borderBottom: '1px solid #F1F5F9' }}>
            <Clock size={16} color="#2563EB" style={{ marginTop: 2 }} />
            <div>
              <strong style={{ fontSize: 14 }}>{h.status.replace(/_/g, ' ')}</strong>
              <p style={{ fontSize: 13, color: '#475569' }}>{h.remarks}</p>
              <span style={{ fontSize: 11, color: '#94A3B8' }}>{new Date(h.timestamp).toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

export function RescheduleBookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [slot, setSlot] = useState(TIME_SLOTS[0]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/bookings/${id}/reschedule`, { appointmentDate: date, timeSlot: slot });
      showToast('Booking rescheduled successfully', 'success');
      navigate(`/bookings/${id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not reschedule', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="card card-pad" style={{ maxWidth: 520 }}>
        <h1 style={{ fontSize: 22, marginBottom: 14 }}>Reschedule Appointment</h1>
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">New Date</label>
            <input type="date" className="form-control" required min={new Date().toISOString().split('T')[0]} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">New Time Slot</label>
            <select className="form-control" value={slot} onChange={(e) => setSlot(e.target.value)}>
              {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to={`/bookings/${id}`} className="btn btn-outline">Cancel</Link>
            <button className="btn btn-primary">Confirm New Slot</button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

export function CancelRefundPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [booking, setBooking] = useState(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    api.get(`/bookings/${id}`).then((r) => setBooking(r.data.data)).catch(() => {});
  }, [id]);

  const confirmCancel = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/bookings/${id}/cancel`, { reason });
      showToast('Booking cancelled and refund request evaluated', 'success');
      navigate(`/bookings/${id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Cancellation failed', 'error');
    }
  };

  return (
    <DashboardLayout>
      <div className="card card-pad" style={{ maxWidth: 620 }}>
        <h1 style={{ fontSize: 22, marginBottom: 10 }}>Cancel Booking &amp; Refund Details</h1>
        <div style={{ background: '#FEF3C7', color: '#92400E', padding: 14, borderRadius: 8, fontSize: 13, marginBottom: 18 }}>
          <strong>Cancellation Policy:</strong> Full refund if cancelled &gt;24h before appointment; 25% fee between 12–24h; 50% fee under 12h. Refunds require verified gateway processing.
        </div>
        {booking?.cancellation ? (
          <div>
            <p><strong>Policy Applied:</strong> {booking.cancellation.policyApplied}</p>
            <p><strong>Cancellation Fee:</strong> ₹{booking.cancellation.cancellationFee}</p>
            <p><strong>Refundable Amount:</strong> ₹{booking.cancellation.refundableAmount}</p>
            <p><strong>Status:</strong> <StatusBadge status={booking.cancellation.status} /></p>
          </div>
        ) : (
          <form onSubmit={confirmCancel}>
            <div className="form-group">
              <label className="form-label">Reason for Cancellation</label>
              <textarea rows={3} className="form-control" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Please tell us why you need to cancel..." />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <Link to={`/bookings/${id}`} className="btn btn-outline">Keep Booking</Link>
              <button className="btn btn-danger">Confirm Cancellation</button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}

export function MyProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ fullName: user?.fullName || '', phone: user?.phone || '' });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/users/profile', form);
      setUser(data.data);
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users/change-password', pwd);
      setPwd({ currentPassword: '', newPassword: '' });
      showToast('Password updated', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Password change failed', 'error');
    }
  };

  return (
    <DashboardLayout>
      <h1 style={{ fontSize: 24, marginBottom: 18 }}>My Profile</h1>
      <div className="grid-2">
        <form onSubmit={saveProfile} className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Personal Details</h3>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-control" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-control" disabled value={user?.email || ''} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <button className="btn btn-primary">Save Changes</button>
        </form>

        <form onSubmit={changePassword} className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Change Password</h3>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input type="password" className="form-control" required value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input type="password" className="form-control" required value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} />
          </div>
          <button className="btn btn-navy">Update Password</button>
        </form>
      </div>
    </DashboardLayout>
  );
}

export function MyAddressesPage() {
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({ label: 'Home', line1: '', line2: '', city: 'Mumbai', state: 'Maharashtra', postalCode: '', landmark: '', isDefault: false });

  const load = () => api.get('/users/addresses').then((r) => setAddresses(r.data.data || []));
  useEffect(() => { load(); }, []);

  const addAddress = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users/addresses', form);
      showToast('Address added', 'success');
      setForm({ label: 'Home', line1: '', line2: '', city: 'Mumbai', state: 'Maharashtra', postalCode: '', landmark: '', isDefault: false });
      load();
    } catch {
      showToast('Could not save address', 'error');
    }
  };

  const remove = async (id) => {
    await api.delete(`/users/addresses/${id}`);
    showToast('Address removed', 'info');
    load();
  };

  return (
    <DashboardLayout>
      <h1 style={{ fontSize: 24, marginBottom: 18 }}>My Addresses</h1>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {addresses.map((a) => (
            <div key={a.id} className="card card-pad" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <strong><MapPin size={14} style={{ verticalAlign: 'middle' }} /> {a.label}</strong>
                {a.isDefault && <span className="badge badge-info" style={{ marginLeft: 8 }}>Default</span>}
                <p style={{ fontSize: 13, color: '#475569', marginTop: 6 }}>{a.formatted}</p>
              </div>
              <button onClick={() => remove(a.id)} className="btn btn-outline btn-sm"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        <form onSubmit={addAddress} className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Add New Address</h3>
          <div className="form-group">
            <label className="form-label">Label</label>
            <select className="form-control" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}>
              <option>Home</option><option>Office</option><option>Other</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Address Line 1</label>
            <input className="form-control" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">City</label>
              <input className="form-control" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Postal Code</label>
              <input className="form-control" required value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">State</label>
            <input className="form-control" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <button className="btn btn-primary btn-block">Save Address</button>
        </form>
      </div>
    </DashboardLayout>
  );
}

export function NotificationsPage() {
  const [items, setItems] = useState([]);
  const load = () => api.get('/notifications').then((r) => setItems(r.data.data?.items || []));
  useEffect(() => { load(); }, []);

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    load();
  };

  return (
    <DashboardLayout>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <h1 style={{ fontSize: 24 }}>Notifications</h1>
        {items.length > 0 && <button onClick={markAll} className="btn btn-outline btn-sm">Mark all read</button>}
      </div>
      <div className="card card-pad">
        {items.length === 0 ? (
          <p style={{ color: '#64748B' }}>You&apos;re all caught up!</p>
        ) : (
          items.map((n) => (
            <div key={n.id} style={{ padding: '12px 0', borderBottom: '1px solid #F1F5F9', opacity: n.read ? 0.7 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong><Bell size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />{n.title}</strong>
                <span style={{ fontSize: 11, color: '#94A3B8' }}>{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}</span>
              </div>
              <p style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{n.message}</p>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}

export function MyReviewsPage() {
  const [reviews, setReviews] = useState([]);
  useEffect(() => {
    api.get('/reviews/mine').then((r) => setReviews(r.data.data || []));
  }, []);

  return (
    <DashboardLayout>
      <h1 style={{ fontSize: 24, marginBottom: 18 }}>My Reviews</h1>
      <div className="card card-pad">
        {reviews.length === 0 ? (
          <p style={{ color: '#64748B' }}>You haven&apos;t submitted any reviews yet. Complete a booking to leave feedback.</p>
        ) : (
          reviews.map((r) => (
            <div key={r.id} style={{ padding: '12px 0', borderBottom: '1px solid #F1F5F9' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>{r.serviceName}</strong>
                <span style={{ color: '#F59E0B', fontWeight: 700 }}>{'★'.repeat(r.rating)}</span>
              </div>
              <p style={{ fontSize: 14, color: '#475569', marginTop: 4 }}>{r.comment}</p>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}

export function InvoicePage() {
  const { bookingId } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get(`/invoices/booking/${bookingId}`)
      .then((r) => setInvoice(r.data.data))
      .catch((e) => setErr(e.response?.data?.message || 'Invoice not available yet'));
  }, [bookingId]);

  return (
    <DashboardLayout>
      {err ? (
        <div className="card card-pad">{err}</div>
      ) : !invoice ? (
        <div className="skeleton" style={{ height: 360 }} />
      ) : (
        /* Matches Screen 8 */
        <div className="card" style={{ maxWidth: 720, overflow: 'hidden' }}>
          <div style={{ background: '#142B4F', color: '#fff', padding: 24, textAlign: 'center' }}>
            <h2 style={{ color: '#fff', fontSize: 24 }}>LocalService</h2>
            <p style={{ fontSize: 12, color: '#CBD5E1' }}>Local Service Marketplace</p>
          </div>
          <div className="card-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ fontSize: 20 }}>TAX INVOICE</h2>
              <a
                href={`${API_BASE}/invoices/booking/${bookingId}/download`}
                className="btn btn-primary btn-sm"
                target="_blank"
                rel="noreferrer"
              >
                <Download size={15} /> Download PDF
              </a>
            </div>
            <div className="grid-2" style={{ fontSize: 13, marginBottom: 20, background: '#F8FAFC', padding: 14, borderRadius: 8 }}>
              <div>
                <p><strong>Invoice No:</strong> {invoice.invoiceNumber}</p>
                <p><strong>Booking ID:</strong> {invoice.bookingCode}</p>
                <p><strong>Date:</strong> {new Date(invoice.issuedAt).toLocaleDateString()}</p>
              </div>
              <div>
                <p><strong>Bill To:</strong> {invoice.customerName}</p>
                <p><strong>Provider:</strong> {invoice.providerName}</p>
                <p><strong>Payment Ref:</strong> {invoice.paymentReference}</p>
              </div>
            </div>
            <div className="table-wrap">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, marginBottom: 18 }}>
              <thead>
                <tr style={{ background: '#EFF6FF', textAlign: 'left' }}>
                  <th style={{ padding: 10 }}>Service Description</th>
                  <th style={{ padding: 10 }}>Qty</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #E2E8F0' }}>
                  <td style={{ padding: 10 }}>{invoice.serviceName}</td>
                  <td style={{ padding: 10 }}>1</td>
                  <td style={{ padding: 10, textAlign: 'right' }}>₹{invoice.subtotal}</td>
                </tr>
              </tbody>
            </table>
            </div>
            <div style={{ width: '100%', maxWidth: 260, marginLeft: 'auto', fontSize: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span>Subtotal</span><span>₹{invoice.subtotal}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span>GST</span><span>₹{invoice.taxAmount}</span></div>
              {Number(invoice.discountAmount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, color: '#16A34A' }}><span>Discount</span><span>-₹{invoice.discountAmount}</span></div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 16, borderTop: '1px solid #E2E8F0', paddingTop: 8 }}>
                <span>Total</span><span>₹{invoice.totalAmount}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
