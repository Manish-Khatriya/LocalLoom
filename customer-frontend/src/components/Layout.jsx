import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, CalendarCheck, ChevronDown, Clock, HelpCircle, LayoutDashboard, LogOut, MapPin,
  Menu, Search, ShieldCheck, Star, User as UserIcon, UserCircle, Wrench, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function BrandLogo({ dark = false }) {
  return (
    <span className="brand-lockup">
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="40" height="40" rx="11" fill={dark ? '#2563EB' : '#142B4F'} />
        <path d="M20 7.5C14.75 7.5 10.5 11.75 10.5 17C10.5 23.6 18.6 31.1 19.35 31.78C19.72 32.12 20.28 32.12 20.65 31.78C21.4 31.1 29.5 23.6 29.5 17C29.5 11.75 25.25 7.5 20 7.5Z" fill={dark ? '#142B4F' : '#2563EB'} />
        <path d="M14.5 17.6L20 13L25.5 17.6V23H22V19.2H18V23H14.5V17.6Z" fill="#FFFFFF" />
        <circle cx="28.5" cy="11.5" r="3.5" fill="#F59E0B" />
      </svg>
      <span className="brand-wordmark" style={{ color: dark ? '#FFFFFF' : '#142B4F' }}>
        Local<span style={{ color: dark ? '#93C5FD' : '#2563EB' }}>Service</span>
      </span>
    </span>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <BrandLogo />
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/services">Services</NavLink>
          <NavLink to="/categories">Categories</NavLink>
          <NavLink to="/contact">Support</NavLink>
        </nav>

        <div className="nav-actions">
          <Link to="/search" className="nav-icon-btn nav-hide-mobile" title="Search Services">
            <Search size={16} />
          </Link>
          {user ? (
            <>
              <Link to="/notifications" className="nav-icon-btn nav-hide-mobile" title="Notifications">
                <Bell size={16} />
              </Link>
              <div className="profile-menu-wrap" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="profile-trigger"
                  aria-expanded={menuOpen}
                >
                  <span className="profile-avatar-dot">
                    <UserCircle size={16} />
                  </span>
                  <span className="profile-name-text">{user.fullName?.split(' ')[0] || 'Account'}</span>
                  <ChevronDown size={13} style={{ transition: 'transform 0.15s', transform: menuOpen ? 'rotate(180deg)' : 'none' }} />
                </button>

                {menuOpen && (
                  <div className="profile-dropdown">
                    <div className="profile-dropdown-header">
                      <strong style={{ display: 'block', fontSize: 13.5, color: '#142B4F' }}>{user.fullName}</strong>
                      <span style={{ fontSize: 12, color: '#64748B' }}>{user.email}</span>
                    </div>
                    <Link to="/dashboard" className="profile-dropdown-item">
                      <LayoutDashboard size={15} /> Dashboard
                    </Link>
                    <Link to="/profile" className="profile-dropdown-item">
                      <UserIcon size={15} /> My Profile
                    </Link>
                    <Link to="/bookings" className="profile-dropdown-item">
                      <CalendarCheck size={15} /> My Bookings
                    </Link>
                    <Link to="/addresses" className="profile-dropdown-item">
                      <MapPin size={15} /> My Addresses
                    </Link>
                    <Link to="/notifications" className="profile-dropdown-item">
                      <Bell size={15} /> Notifications
                    </Link>
                    <div className="profile-dropdown-divider" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="profile-dropdown-item profile-dropdown-logout"
                    >
                      <LogOut size={15} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">
              Login
            </Link>
          )}
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileNavOpen && (
        <nav className="mobile-nav-drawer">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/services">Services</NavLink>
          <NavLink to="/categories">Categories</NavLink>
          <NavLink to="/search">Search Services</NavLink>
          <NavLink to="/contact">Support</NavLink>
          {!user && <NavLink to="/register">Create Account</NavLink>}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <div className="brand" style={{ color: '#fff', marginBottom: 10 }}>
              <BrandLogo dark />
            </div>
            <p style={{ fontSize: 13.5, color: '#94A3B8', maxWidth: 300 }}>
              Verified electricians, plumbers, AC technicians, cleaners, painters and carpenters at your doorstep.
            </p>
            <span className="footer-trust-pill">
              <ShieldCheck size={15} /> 100% Verified Professionals
            </span>
          </div>
          <div>
            <h4>Services</h4>
            <Link to="/services?category=ac-repair">AC Repair</Link>
            <Link to="/services?category=electrician">Electrician</Link>
            <Link to="/services?category=plumbing">Plumbing</Link>
            <Link to="/services?category=home-cleaning">Home Cleaning</Link>
          </div>
          <div>
            <h4>Customer</h4>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/bookings">My Bookings</Link>
            <Link to="/addresses">My Addresses</Link>
            <Link to="/contact">Contact &amp; Support</Link>
          </div>
          <div className="footer-legal-col">
            <h4>Legal &amp; Policies</h4>
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/contact">Help Center</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} LocalService Marketplace. All rights reserved.</span>
          <div className="footer-bottom-links">
            <Link to="/terms">Terms</Link>
            <span>•</span>
            <Link to="/privacy">Privacy</Link>
            <span>•</span>
            <Link to="/contact">Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="container" style={{ padding: '48px 20px' }}>
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
}

export function DashboardLayout({ children }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/bookings', label: 'My Bookings', icon: CalendarCheck },
    { to: '/profile', label: 'My Profile', icon: UserIcon },
    { to: '/addresses', label: 'My Addresses', icon: MapPin },
    { to: '/reviews', label: 'My Reviews', icon: Star },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/contact', label: 'Support', icon: HelpCircle },
  ];

  return (
    <div className="container dash-shell">
      <aside className="dash-sidebar">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className="dash-nav-item">
              <Icon size={17} /> {item.label}
            </NavLink>
          );
        })}
        <button
          onClick={async () => { await logout(); navigate('/'); }}
          className="dash-nav-item"
          style={{ width: '100%', border: 'none', background: 'transparent', cursor: 'pointer', marginTop: 8, color: '#DC2626' }}
        >
          <LogOut size={17} /> Logout
        </button>
      </aside>
      <main>{children}</main>
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = (status || '').toUpperCase();
  let cls = 'badge-neutral';
  if (['CONFIRMED', 'COMPLETED', 'CAPTURED', 'PAID', 'PROCESSED', 'REFUNDED'].includes(s)) cls = 'badge-success';
  else if (['PENDING_PAYMENT', 'PROVIDER_ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS', 'REFUND_PENDING', 'PENDING'].includes(s)) cls = 'badge-info';
  else if (['CANCELLED', 'PAYMENT_FAILED', 'FAILED', 'REJECTED'].includes(s)) cls = 'badge-danger';
  return <span className={`badge ${cls}`}>{s.replace(/_/g, ' ')}</span>;
}

export function ServiceCard({ service }) {
  return (
    <div className="card service-card">
      <div className="service-card-media">
        <img
          src={service.imageUrl || 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80'}
          alt={service.name}
          className="service-card-img"
        />
        <span className="service-duration-pill">
          <Clock size={12} /> {service.durationMinutes || 60} mins
        </span>
      </div>
      <div className="service-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="badge badge-info" style={{ fontSize: 11.5 }}>{service.categoryName}</span>
          <span style={{ fontSize: 12.5, color: '#D97706', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Star size={13} fill="#F59E0B" color="#F59E0B" /> {Number(service.averageRating || 4.8).toFixed(1)}
          </span>
        </div>
        <h3 style={{ fontSize: 16.5, marginBottom: 6, lineHeight: 1.3 }}>{service.name}</h3>
        <p style={{ fontSize: 13.5, color: '#64748B', marginBottom: 16, flex: 1 }}>
          {service.shortDescription}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #F1F5F9', paddingTop: 14 }}>
          <div>
            <span style={{ fontSize: 11, color: '#64748B', display: 'block', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Starts at</span>
            <strong style={{ fontSize: 19, color: '#142B4F' }}>₹{service.basePrice}</strong>
          </div>
          <Link to={`/services/${service.slug || service.id}`} className="btn btn-accent btn-sm">
            Book Now →
          </Link>
        </div>
      </div>
    </div>
  );
}
