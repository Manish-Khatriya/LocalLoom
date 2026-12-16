import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Banknote, Building2, CheckCircle2, CreditCard, Lock, ShieldCheck, Smartphone, Wallet, XCircle } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/Layout';

const TIME_SLOTS = ['09:00 AM - 11:00 AM', '11:00 AM - 01:00 PM', '02:00 PM - 04:00 PM', '04:00 PM - 06:00 PM'];
const DRAFT_KEY = 'ls_booking_draft';

function readDraft() {
  try { return JSON.parse(sessionStorage.getItem(DRAFT_KEY) || '{}'); } catch { return {}; }
}
function saveDraft(patch) {
  const next = { ...readDraft(), ...patch };
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  return next;
}

export function BookingFormPage() {
  const { serviceId } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [service, setService] = useState(null);

  const initial = readDraft();
  const [date, setDate] = useState(params.get('date') || initial.appointmentDate || new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [slot, setSlot] = useState(params.get('slot') || initial.timeSlot || TIME_SLOTS[0]);
  const [contactName, setContactName] = useState(initial.contactName || user?.fullName || '');
  const [contactPhone, setContactPhone] = useState(initial.contactPhone || user?.phone || '');
  const [problemDescription, setProblemDescription] = useState(initial.problemDescription || '');

  useEffect(() => {
    api.get(`/services/${serviceId}`).then((r) => setService(r.data.data)).catch(() => {});
  }, [serviceId]);

  const handleNext = (e) => {
    e.preventDefault();
    saveDraft({ serviceId: Number(serviceId), appointmentDate: date, timeSlot: slot, contactName, contactPhone, problemDescription });
    navigate(`/book/${serviceId}/address`);
  };

  return (
    <div className="container" style={{ padding: '32px 20px', maxWidth: 760 }}>
      <h1 style={{ fontSize: 26, marginBottom: 6 }}>Step 1 of 3 — Booking Details</h1>
      <p style={{ color: '#64748B', marginBottom: 22 }}>{service ? `${service.name} — ₹${service.basePrice}` : 'Loading service...'}</p>

      <form onSubmit={handleNext} className="card card-pad">
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Appointment Date</label>
            <input type="date" className="form-control" required min={new Date().toISOString().split('T')[0]} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Preferred Time Slot</label>
            <select className="form-control" value={slot} onChange={(e) => setSlot(e.target.value)}>
              {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Contact Person Name</label>
            <input className="form-control" required value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Contact Phone</label>
            <input className="form-control" required value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Problem Description / Special Instructions</label>
          <textarea rows={3} className="form-control" placeholder="Describe the issue briefly so the technician brings the right tools..." value={problemDescription} onChange={(e) => setProblemDescription(e.target.value)} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <Link to={`/services/${serviceId}`} className="btn btn-outline">Back</Link>
          <button type="submit" className="btn btn-primary">Continue to Address →</button>
        </div>
      </form>
    </div>
  );
}

export function AddressSelectionPage() {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState([]);
  const [selectedId, setSelectedId] = useState(readDraft().addressId || null);
  const [customAddress, setCustomAddress] = useState(readDraft().customAddress || '');

  useEffect(() => {
    api.get('/users/addresses').then((r) => {
      const list = r.data.data || [];
      setAddresses(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    }).catch(() => {});
  }, []);

  const handleNext = (e) => {
    e.preventDefault();
    if (!selectedId && !customAddress.trim()) {
      showToast('Please select a saved address or enter a service address', 'error');
      return;
    }
    const chosen = addresses.find((a) => a.id === selectedId);
    saveDraft({
      addressId: selectedId || null,
      customAddress: selectedId ? chosen?.formatted : customAddress.trim(),
    });
    navigate(`/book/${serviceId}/summary`);
  };

  return (
    <div className="container" style={{ padding: '32px 20px', maxWidth: 760 }}>
      <h1 style={{ fontSize: 26, marginBottom: 6 }}>Step 2 of 3 — Select Service Address</h1>
      <p style={{ color: '#64748B', marginBottom: 22 }}>Choose a saved address or enter a new address for this appointment.</p>

      <form onSubmit={handleNext} className="card card-pad">
        {addresses.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {addresses.map((addr) => (
              <label
                key={addr.id}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 8, cursor: 'pointer',
                  border: selectedId === addr.id ? '2px solid #2563EB' : '1px solid #E2E8F0',
                  background: selectedId === addr.id ? '#EFF6FF' : '#fff',
                }}
              >
                <input type="radio" name="addr" checked={selectedId === addr.id} onChange={() => setSelectedId(addr.id)} style={{ marginTop: 4 }} />
                <div>
                  <strong>{addr.label}</strong> {addr.isDefault && <span className="badge badge-info" style={{ marginLeft: 6 }}>Default</span>}
                  <p style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{addr.formatted}</p>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Or Enter a One-Time Service Address</label>
          <textarea
            rows={2}
            className="form-control"
            placeholder="Flat/House No, Street, Area, City, PIN"
            value={customAddress}
            onChange={(e) => { setSelectedId(null); setCustomAddress(e.target.value); }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <Link to="/addresses" style={{ fontSize: 13, color: '#2563EB', fontWeight: 600 }}>Manage Saved Addresses</Link>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to={`/book/${serviceId}`} className="btn btn-outline">Back</Link>
            <button type="submit" className="btn btn-primary">Review Booking Summary →</button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function BookingSummaryPage() {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [service, setService] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const draft = readDraft();

  useEffect(() => {
    api.get(`/services/${serviceId}`).then((r) => setService(r.data.data)).catch(() => {});
  }, [serviceId]);

  if (!service) return <div className="container" style={{ padding: 40 }}><div className="skeleton" style={{ height: 280 }} /></div>;

  const base = Number(service.basePrice);
  const taxable = Math.max(0, base - discount);
  const tax = Number(((taxable * Number(service.taxRate)) / 100).toFixed(2));
  const total = Number((taxable + tax).toFixed(2));

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const { data } = await api.post('/coupons/validate', { code: couponCode.trim(), amount: base });
      setDiscount(Number(data.data.discountAmount));
      showToast(`Coupon ${data.data.code} applied! Saved ₹${data.data.discountAmount}`, 'success');
    } catch (err) {
      setDiscount(0);
      showToast(err.response?.data?.message || 'Invalid coupon', 'error');
    }
  };

  const confirmAndPay = async () => {
    if (!termsAccepted) {
      showToast('Please accept the Terms & Conditions and Cancellation Policy', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        serviceId: Number(serviceId),
        addressId: draft.addressId || null,
        customAddress: draft.customAddress,
        contactName: draft.contactName,
        contactPhone: draft.contactPhone,
        problemDescription: draft.problemDescription,
        appointmentDate: draft.appointmentDate,
        timeSlot: draft.timeSlot,
        couponCode: discount > 0 ? couponCode.trim() : null,
        termsAccepted: true,
      });
      sessionStorage.removeItem(DRAFT_KEY);
      navigate(`/payment/${data.data.id}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create booking', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '32px 20px', maxWidth: 820 }}>
      <h1 style={{ fontSize: 26, marginBottom: 6 }}>Step 3 of 3 — Booking Summary</h1>
      <p style={{ color: '#64748B', marginBottom: 22 }}>Review your appointment, pricing breakdown, and cancellation policy before payment.</p>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>{service.name}</h3>
          <p style={{ fontSize: 14, color: '#475569', marginBottom: 8 }}><strong>Date:</strong> {draft.appointmentDate}</p>
          <p style={{ fontSize: 14, color: '#475569', marginBottom: 8 }}><strong>Time Slot:</strong> {draft.timeSlot}</p>
          <p style={{ fontSize: 14, color: '#475569', marginBottom: 8 }}><strong>Contact:</strong> {draft.contactName} ({draft.contactPhone})</p>
          <p style={{ fontSize: 14, color: '#475569', marginBottom: 14 }}><strong>Address:</strong> {draft.customAddress}</p>

          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: 12, fontSize: 12, color: '#475569' }}>
            <strong>Cancellation Policy:</strong> Free cancellation &gt;24h before appointment. 25% fee between 12–24h, 50% under 12h.
          </div>
        </div>

        <div className="card card-pad">
          <h3 style={{ marginBottom: 14 }}>Price Breakdown</h3>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input className="form-control" placeholder="Coupon code (e.g. WELCOME100)" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
            <button type="button" onClick={applyCoupon} className="btn btn-outline">Apply</button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 14 }}>
            <span>Service Base Price</span><span>₹{base.toFixed(2)}</span>
          </div>
          {discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 14, color: '#16A34A' }}>
              <span>Coupon Discount</span><span>- ₹{discount.toFixed(2)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 14 }}>
            <span>GST ({service.taxRate}%)</span><span>₹{tax.toFixed(2)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid #E2E8F0', fontSize: 18, fontWeight: 800 }}>
            <span>Total Payable</span><span>₹{total.toFixed(2)}</span>
          </div>

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#475569', margin: '18px 0' }}>
            <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} style={{ marginTop: 3 }} />
            <span>I agree to the <Link to="/terms" style={{ color: '#2563EB', textDecoration: 'underline' }}>Terms &amp; Conditions</Link> and Cancellation Policy.</span>
          </label>

          <button disabled={submitting} onClick={confirmAndPay} className="btn btn-primary btn-lg btn-block">
            {submitting ? 'Creating Booking...' : `Proceed to Pay ₹${total.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

const PAYMENT_OPTIONS = [
  { id: 'upi', label: 'UPI', desc: 'Google Pay, PhonePe, Paytm, BHIM UPI', icon: Smartphone, online: true },
  { id: 'card', label: 'Credit / Debit Cards', desc: 'Visa, Mastercard, RuPay & Maestro', icon: CreditCard, online: true },
  { id: 'netbanking', label: 'Net Banking', desc: 'HDFC, ICICI, SBI, Axis & 50+ Indian banks', icon: Building2, online: true },
  { id: 'wallet', label: 'Wallets', desc: 'Paytm, Mobikwik, Freecharge & more', icon: Wallet, online: true },
  { id: 'cod', label: 'Pay After Service', desc: 'Pay via Cash or UPI directly after service completion', icon: Banknote, online: false },
];

export function RazorpayPaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [booking, setBooking] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [loading, setLoading] = useState(false);
  const [configError, setConfigError] = useState('');

  useEffect(() => {
    api.get(`/bookings/${bookingId}`).then((r) => setBooking(r.data.data)).catch(() => {});
  }, [bookingId]);

  const handlePayAfterService = async () => {
    setLoading(true);
    setConfigError('');
    try {
      await api.post(`/payments/pay-after-service/${bookingId}`);
      showToast('Booking confirmed! Pay after service completion.', 'success');
      navigate(`/booking-confirmation/${bookingId}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not confirm Pay After Service booking';
      setConfigError(msg);
      showToast(msg, 'error');
      setLoading(false);
    }
  };

  const startRazorpay = async () => {
    if (selectedMethod === 'cod') {
      await handlePayAfterService();
      return;
    }

    setLoading(true);
    setConfigError('');
    try {
      const { data } = await api.post(`/payments/create-order/${bookingId}`);
      const order = data.data;

      if (!window.Razorpay) {
        setConfigError('Razorpay Checkout SDK could not load. Please check your internet connection.');
        setLoading(false);
        return;
      }

      const methodLabel = PAYMENT_OPTIONS.find((m) => m.id === selectedMethod)?.label || 'Razorpay';
      const options = {
        key: order.razorpayKeyId,
        amount: order.amount,
        currency: order.currency,
        name: 'LocalService',
        description: `Booking ${order.bookingCode}`,
        order_id: order.razorpayOrderId,
        prefill: {
          name: order.customerName,
          email: order.customerEmail,
          contact: order.customerPhone,
          method: selectedMethod,
        },
        theme: { color: '#2563EB' },
        handler: async (response) => {
          try {
            await api.post('/payments/verify', {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              paymentMethod: methodLabel,
            });
            navigate(`/payment/success/${bookingId}`);
          } catch (err) {
            showToast(err.response?.data?.message || 'Payment verification failed', 'error');
            navigate(`/payment/failure/${bookingId}`);
          }
        },
        modal: {
          ondismiss: async () => {
            await api.post('/payments/failure', {
              razorpayOrderId: order.razorpayOrderId,
              reason: 'Checkout dismissed by customer',
            }).catch(() => {});
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        await api.post('/payments/failure', {
          razorpayOrderId: order.razorpayOrderId,
          reason: resp.error?.description || 'Payment failed',
        }).catch(() => {});
        navigate(`/payment/failure/${bookingId}`);
      });
      rzp.open();
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to initiate Razorpay payment';
      setConfigError(msg);
      showToast(msg, 'error');
      setLoading(false);
    }
  };

  if (!booking) return <div className="container" style={{ padding: 40 }}><div className="skeleton" style={{ height: 260 }} /></div>;

  return (
    <div className="container" style={{ padding: '36px 20px', maxWidth: 600 }}>
      {/* Matches Screen 7 with selectable UPI, Cards, Net Banking, Wallets & Pay After Service */}
      <div className="card card-pad">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 style={{ fontSize: 22 }}>Complete Your Payment</h1>
            <p style={{ fontSize: 13, color: '#64748B' }}>Choose your preferred payment method</p>
          </div>
          <strong style={{ fontSize: 24, color: '#142B4F' }}>₹{booking.totalAmount}</strong>
        </div>

        <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: 14, marginBottom: 20, fontSize: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ color: '#64748B' }}>Booking ID</span><strong>{booking.bookingCode}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ color: '#64748B' }}>Service</span><strong>{booking.serviceName}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748B' }}>Status</span><StatusBadge status={booking.status} />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
          {PAYMENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = selectedMethod === opt.id;
            return (
              <label
                key={opt.id}
                onClick={() => setSelectedMethod(opt.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '13px 14px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  border: active ? '2px solid #2563EB' : '1px solid #E2E8F0',
                  background: active ? '#EFF6FF' : '#fff',
                  transition: 'all 0.15s ease',
                }}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={active}
                  onChange={() => setSelectedMethod(opt.id)}
                  style={{ accentColor: '#2563EB' }}
                />
                <span style={{
                  width: 38, height: 38, borderRadius: 9, flexShrink: 0, display: 'grid', placeItems: 'center',
                  background: active ? '#2563EB' : '#F1F5F9', color: active ? '#fff' : '#142B4F',
                }}>
                  <Icon size={18} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 14, color: '#142B4F' }}>{opt.label}</strong>
                    {opt.id === 'upi' && <span className="badge badge-success" style={{ fontSize: 10.5 }}>Instant</span>}
                    {opt.id === 'cod' && <span className="badge badge-warn" style={{ fontSize: 10.5 }}>No Advance</span>}
                  </div>
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{opt.desc}</div>
                </div>
              </label>
            );
          })}
        </div>

        {configError && (
          <div style={{ background: '#FEF3C7', color: '#92400E', padding: 12, borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
            {configError}
          </div>
        )}

        <button disabled={loading} onClick={startRazorpay} className="btn btn-primary btn-lg btn-block">
          <Lock size={16} />{' '}
          {loading
            ? 'Processing...'
            : selectedMethod === 'cod'
              ? `Confirm Booking (Pay ₹${booking.totalAmount} After Service)`
              : `Pay ₹${booking.totalAmount} Securely`}
        </button>

        <p style={{ textAlign: 'center', fontSize: 12, color: '#64748B', marginTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <ShieldCheck size={15} color="#16A34A" />
          {selectedMethod === 'cod'
            ? 'Pay via Cash or UPI at your doorstep once service is done'
            : 'Powered by Razorpay • Backend HMAC Signature Verified'}
        </p>
      </div>
    </div>
  );
}

export function PaymentSuccessPage() {
  const { bookingId } = useParams();
  return (
    <div className="container" style={{ padding: '48px 20px', maxWidth: 560, textAlign: 'center' }}>
      <div className="card card-pad">
        <CheckCircle2 size={54} color="#16A34A" style={{ margin: '0 auto 14px' }} />
        <h1 style={{ fontSize: 26, marginBottom: 8 }}>Payment Verified!</h1>
        <p style={{ color: '#475569', marginBottom: 22 }}>
          Your payment has been cryptographically verified and your service booking is confirmed.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to={`/booking-confirmation/${bookingId}`} className="btn btn-primary">View Confirmation</Link>
          <Link to={`/bookings/${bookingId}/track`} className="btn btn-outline">Track Booking</Link>
        </div>
      </div>
    </div>
  );
}

export function PaymentFailurePage() {
  const { bookingId } = useParams();
  return (
    <div className="container" style={{ padding: '48px 20px', maxWidth: 560, textAlign: 'center' }}>
      <div className="card card-pad">
        <XCircle size={54} color="#DC2626" style={{ margin: '0 auto 14px' }} />
        <h1 style={{ fontSize: 26, marginBottom: 8 }}>Payment Not Completed</h1>
        <p style={{ color: '#475569', marginBottom: 22 }}>
          Your payment was declined or cancelled. Your booking has not been confirmed yet — you can safely retry payment below.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to={`/payment/${bookingId}`} className="btn btn-primary">Retry Payment</Link>
          <Link to="/bookings" className="btn btn-outline">My Bookings</Link>
        </div>
      </div>
    </div>
  );
}

export function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    api.get(`/bookings/${bookingId}`).then((r) => setBooking(r.data.data)).catch(() => {});
  }, [bookingId]);

  if (!booking) return <div className="container" style={{ padding: 40 }}><div className="skeleton" style={{ height: 260 }} /></div>;

  return (
    <div className="container" style={{ padding: '40px 20px', maxWidth: 640 }}>
      <div className="card card-pad">
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <CheckCircle2 size={46} color="#16A34A" style={{ marginBottom: 8 }} />
          <h1>Booking Confirmed!</h1>
          <p style={{ color: '#64748B' }}>Booking Reference: <strong>{booking.bookingCode}</strong></p>
        </div>
        <div style={{ background: '#F8FAFC', borderRadius: 8, padding: 16, marginBottom: 22, fontSize: 14 }}>
          <p style={{ marginBottom: 6 }}><strong>Service:</strong> {booking.serviceName}</p>
          <p style={{ marginBottom: 6 }}><strong>Schedule:</strong> {booking.appointmentDate} • {booking.timeSlot}</p>
          <p style={{ marginBottom: 6 }}><strong>Address:</strong> {booking.serviceAddress}</p>
          <p><strong>Total Paid:</strong> ₹{booking.totalAmount}</p>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to={`/bookings/${booking.id}/track`} className="btn btn-primary">Track Booking</Link>
          <Link to={`/invoices/${booking.id}`} className="btn btn-outline">View Invoice</Link>
          <Link to="/dashboard" className="btn btn-outline">Go to Dashboard</Link>
        </div>
      </div>
    </div>
  );
}
