import React, { useEffect, useState } from 'react';
import { NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, Briefcase, CalendarCheck, CreditCard, FileText, FolderKanban,
  LayoutDashboard, LogOut, Menu, RotateCcw, ScrollText, Settings, ShieldCheck, Star, Tag, Users, Wrench, X
} from 'lucide-react';
import { useAdminAuth } from '../context/AuthContext';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/users', label: 'Customers', icon: Users },
  { to: '/services', label: 'Services', icon: Wrench },
  { to: '/categories', label: 'Categories', icon: FolderKanban },
  { to: '/providers', label: 'Providers', icon: Briefcase },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/refunds', label: 'Refunds', icon: RotateCcw },
  { to: '/invoices', label: 'Invoices', icon: FileText },
  { to: '/reviews', label: 'Reviews', icon: Star },
  { to: '/coupons', label: 'Coupons', icon: Tag },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function ProtectedAdminRoute({ children }) {
  const { admin, loading } = useAdminAuth();
  if (loading) return <div style={{ padding: 48, textAlign: 'center' }}>Loading Admin Panel...</div>;
  if (!admin) return <Navigate to="/login" replace />;
  return children;
}

export function AdminLayout({ title, subtitle, actions, children }) {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  return (
    <div className="admin-shell">
      {drawerOpen && <div className="admin-backdrop" onClick={() => setDrawerOpen(false)} />}
      <aside className={`admin-sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="admin-brand" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg width="34" height="34" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <rect width="40" height="40" rx="11" fill="#142B4F" />
              <path d="M20 7.5C14.75 7.5 10.5 11.75 10.5 17C10.5 23.6 18.6 31.1 19.35 31.78C19.72 32.12 20.28 32.12 20.65 31.78C21.4 31.1 29.5 23.6 29.5 17C29.5 11.75 25.25 7.5 20 7.5Z" fill="#2563EB" />
              <path d="M14.5 17.6L20 13L25.5 17.6V23H22V19.2H18V23H14.5V17.6Z" fill="#FFFFFF" />
              <circle cx="28.5" cy="11.5" r="3.5" fill="#F59E0B" />
            </svg>
            <span style={{ letterSpacing: '-0.02em' }}>Local<span style={{ color: '#2563EB' }}>Admin</span></span>
          </div>
          <button type="button" className="admin-close-btn" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        <nav style={{ flex: 1 }}>
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className="admin-nav-item">
                <Icon size={16} /> {item.label}
              </NavLink>
            );
          })}
        </nav>
        <button
          onClick={async () => { await logout(); navigate('/login'); }}
          className="admin-nav-item"
          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#DC2626', marginTop: 10 }}
        >
          <LogOut size={16} /> Sign Out
        </button>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button type="button" className="admin-menu-btn" onClick={() => setDrawerOpen(true)} aria-label="Open navigation">
              <Menu size={19} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: 20, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</h2>
              {subtitle && <span className="admin-topbar-subtitle" style={{ fontSize: 12.5, color: '#64748B', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{subtitle}</span>}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            {actions}
            <div className="admin-user-pill">
              <span className="admin-avatar">
                {(admin?.fullName || 'A').slice(0, 1).toUpperCase()}
              </span>
              <span className="admin-user-name" style={{ fontSize: 13, fontWeight: 600, color: '#142B4F' }}>{admin?.fullName}</span>
            </div>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>

      {/* Mobile Bottom Quick Navigation Bar */}
      <nav className="admin-mobile-bottom-nav" aria-label="Admin quick navigation">
        <NavLink to="/" end className="admin-bottom-tab">
          <LayoutDashboard size={18} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/bookings" className="admin-bottom-tab">
          <CalendarCheck size={18} />
          <span>Bookings</span>
        </NavLink>
        <NavLink to="/users" className="admin-bottom-tab">
          <Users size={18} />
          <span>Users</span>
        </NavLink>
        <NavLink to="/refunds" className="admin-bottom-tab">
          <RotateCcw size={18} />
          <span>Refunds</span>
        </NavLink>
        <button type="button" onClick={() => setDrawerOpen(true)} className="admin-bottom-tab">
          <Menu size={18} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = (status || '').toUpperCase();
  let cls = 'badge-neutral';
  if (['CONFIRMED', 'COMPLETED', 'CAPTURED', 'PAID', 'PROCESSED', 'REFUNDED', 'ACTIVE'].includes(s)) cls = 'badge-success';
  else if (['PENDING_PAYMENT', 'PROVIDER_ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS', 'REFUND_PENDING', 'PENDING'].includes(s)) cls = 'badge-info';
  else if (['CANCELLED', 'PAYMENT_FAILED', 'FAILED', 'REJECTED', 'INACTIVE'].includes(s)) cls = 'badge-danger';
  return <span className={`badge ${cls}`}>{s.replace(/_/g, ' ')}</span>;
}
