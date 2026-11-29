import React from 'react';
import { NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, Briefcase, CalendarCheck, CreditCard, FileText, FolderKanban,
  LayoutDashboard, LogOut, RotateCcw, ScrollText, Settings, ShieldCheck, Star, Tag, Users, Wrench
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

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span style={{ width: 32, height: 32, borderRadius: 8, background: '#142B4F', color: '#fff', display: 'grid', placeItems: 'center' }}>
            <ShieldCheck size={18} />
          </span>
          <span>Admin Panel</span>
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
          <div>
            <h2 style={{ fontSize: 20, lineHeight: 1.2 }}>{title}</h2>
            {subtitle && <span style={{ fontSize: 12.5, color: '#64748B' }}>{subtitle}</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {actions}
            <div className="admin-user-pill">
              <span className="admin-avatar">
                {(admin?.fullName || 'A').slice(0, 1).toUpperCase()}
              </span>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#142B4F' }}>{admin?.fullName}</span>
            </div>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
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
