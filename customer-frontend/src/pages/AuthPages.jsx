import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/client';

function PasswordInput({ value, onChange, placeholder, required = true }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        type={show ? 'text' : 'password'}
        className="form-control"
        style={{ paddingRight: 42 }}
        required={required}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Hide password' : 'Show password'}
        style={{
          position: 'absolute',
          right: 10,
          top: '50%',
          transform: 'translateY(-50%)',
          border: 'none',
          background: 'transparent',
          color: '#64748B',
          cursor: 'pointer',
          display: 'grid',
          placeItems: 'center',
          padding: 4,
        }}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function AuthSplitShell({ activeTab, children }) {
  return (
    <div className="container" style={{ padding: '44px 20px', maxWidth: 920 }}>
      <div className="card auth-split-grid">
        <div className="auth-panel" style={{ background: '#EFF6FF', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <img
              src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=800&q=80"
              alt="Modern home"
              className="auth-hero-photo"
            />
            <h2 style={{ fontSize: 22, marginBottom: 8 }}>Join LocalService</h2>
            <p style={{ fontSize: 14, color: '#475569', marginBottom: 18 }}>
              Get access to trusted local professionals, real-time tracking, and instant GST invoices.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, fontWeight: 500 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={17} color="#16A34A" /> Book Verified Services</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={17} color="#16A34A" /> Track Bookings Live</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle2 size={17} color="#16A34A" /> Secure Razorpay Payments</span>
            </div>
          </div>
          <p style={{ fontSize: 12, color: '#64748B', marginTop: 24 }}>
            Trusted by homeowners • 100% secure &amp; verified professionals
          </p>
        </div>

        <div className="auth-panel">
          {activeTab && (
            <div style={{ display: 'flex', borderBottom: '1px solid #E2E8F0', marginBottom: 24 }}>
              <Link
                to="/login"
                style={{
                  flex: 1, textAlign: 'center', paddingBottom: 10, fontWeight: 600,
                  borderBottom: activeTab === 'login' ? '2px solid #2563EB' : '2px solid transparent',
                  color: activeTab === 'login' ? '#2563EB' : '#64748B',
                }}
              >
                Login
              </Link>
              <Link
                to="/register"
                style={{
                  flex: 1, textAlign: 'center', paddingBottom: 10, fontWeight: 600,
                  borderBottom: activeTab === 'register' ? '2px solid #2563EB' : '2px solid transparent',
                  color: activeTab === 'register' ? '#2563EB' : '#64748B',
                }}
              >
                Register
              </Link>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      showToast('Welcome back!', 'success');
      navigate(location.state?.from || '/dashboard');
    } catch (err) {
      showToast(err.response?.data?.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell activeTab="login">
      <form onSubmit={submit}>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" />
        </div>
        <div className="form-group">
          <label className="form-label">Password</label>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />
        </div>
        <div style={{ textAlign: 'right', marginBottom: 18 }}>
          <Link to="/forgot-password" style={{ fontSize: 13, color: '#2563EB', fontWeight: 500 }}>Forgot Password?</Link>
        </div>
        <button disabled={loading} className="btn btn-primary btn-block btn-lg">
          {loading ? 'Signing in...' : 'Login'}
        </button>
        <p style={{ textAlign: 'center', fontSize: 13, color: '#64748B', marginTop: 18 }}>
          Don&apos;t have an account? <Link to="/register" style={{ color: '#2563EB', fontWeight: 600 }}>Register</Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      showToast('Account created successfully!', 'success');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.data
        ? Object.values(err.response.data.data).join(', ')
        : err.response?.data?.message || 'Registration failed';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell activeTab="register">
      <form onSubmit={submit}>
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input className="form-control" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="e.g. Manish Khatiya" />
        </div>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
        </div>
        <div className="form-group">
          <label className="form-label">Phone Number</label>
          <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
        </div>
        <div className="form-group">
          <label className="form-label">Password</label>
          <PasswordInput value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 8 chars, upper, lower & number" />
        </div>
        <button disabled={loading} className="btn btn-primary btn-block btn-lg">
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
    </AuthSplitShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { showToast } = useToast();

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      showToast('If an account exists, a reset link has been sent.', 'success');
    } catch {
      showToast('Something went wrong', 'error');
    }
  };

  return (
    <AuthSplitShell>
      <h2 style={{ marginBottom: 8 }}>Forgot Password</h2>
      <p style={{ fontSize: 14, color: '#64748B', marginBottom: 20 }}>
        Enter your registered email and we will send you a secure reset link.
      </p>
      {sent ? (
        <div className="badge badge-success" style={{ padding: 14, borderRadius: 8, display: 'block' }}>
          Check your email inbox (or server logs when SMTP is disabled) for the password reset link.
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button className="btn btn-primary btn-block">Send Reset Link</button>
        </form>
      )}
      <p style={{ marginTop: 18, fontSize: 13 }}><Link to="/login" style={{ color: '#2563EB' }}>← Back to Login</Link></p>
    </AuthSplitShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      showToast('Password reset successful! Please login.', 'success');
      navigate('/login');
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid or expired token', 'error');
    }
  };

  return (
    <AuthSplitShell>
      <h2 style={{ marginBottom: 8 }}>Reset Password</h2>
      <form onSubmit={submit}>
        <div className="form-group">
          <label className="form-label">Reset Token</label>
          <input className="form-control" required value={token} onChange={(e) => setToken(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">New Password</label>
          <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 chars, upper, lower & number" />
        </div>
        <button className="btn btn-primary btn-block">Update Password</button>
      </form>
    </AuthSplitShell>
  );
}
