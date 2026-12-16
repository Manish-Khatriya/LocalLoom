import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Camera, CheckCircle2, Clock, Cpu, Droplets, Hammer, Mail, MapPin, PaintRoller, Phone,
  Scissors, Search, ShieldAlert, ShieldCheck, Sparkles, Star, Trees, Wind, Wrench, Zap
} from 'lucide-react';
import api from '../api/client';
import { ServiceCard } from '../components/Layout';
import { useToast } from '../context/ToastContext';

const ICON_MAP = {
  Wrench, Zap, Sparkles, Wind, PaintRoller, Hammer,
  Cpu, ShieldAlert, Scissors, Droplets, Camera, Trees,
};

const HERO_SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80',
    alt: 'Licensed electrician at work',
    rating: '4.9★',
    title: 'Licensed Electricians',
    subtitle: '190+ safe installations & repairs',
  },
  {
    image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=1000&q=80',
    alt: 'AC repair specialist',
    rating: '4.8★',
    title: 'AC Repair & Servicing',
    subtitle: '90-day cooling warranty included',
  },
  {
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1000&q=80',
    alt: 'Home deep cleaning team',
    rating: '4.9★',
    title: 'Deep Home Cleaning',
    subtitle: 'Eco-safe hospital-grade sanitization',
  },
  {
    image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=1000&q=80',
    alt: 'Professional plumber',
    rating: '4.8★',
    title: 'Verified Plumbers',
    subtitle: 'Same-day leak fix & fittings',
  },
  {
    image: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=1000&q=80',
    alt: 'Interior home painting',
    rating: '4.8★',
    title: 'Interior Painting',
    subtitle: 'Clean finish & furniture masking',
  },
];

export function HomePage() {
  const [categories, setCategories] = useState([]);
  const [popular, setPopular] = useState([]);
  const [query, setQuery] = useState('');
  const [slideIdx, setSlideIdx] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.data || [])).catch(() => {});
    api.get('/services/popular').then((r) => setPopular(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const activeSlide = HERO_SLIDES[slideIdx];

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : '/services');
  };

  return (
    <div>
      {/* Hero Section matching Screen 1 */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-info" style={{ marginBottom: 14 }}>Fast • Reliable • Professional</span>
            <h1>Find &amp; Book Trusted Local Services Near You</h1>
            <p className="hero-sub">
              Verified electricians, plumbers, AC technicians, home cleaners, painters and carpenters at transparent upfront prices.
            </p>
            <form onSubmit={handleSearch} className="hero-search">
              <Search size={18} color="#64748B" />
              <input
                type="text"
                placeholder="Search for services (e.g. Plumber, Electrician, AC Repair)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-accent">
                Search
              </button>
            </form>
            <div style={{ display: 'flex', gap: 22, marginTop: 22, fontSize: 13.5, color: '#475569', flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CheckCircle2 size={16} color="#2563EB" /> Verified Experts</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CheckCircle2 size={16} color="#2563EB" /> Same-Day Slots</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CheckCircle2 size={16} color="#2563EB" /> Upfront Pricing</span>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-carousel">
              {HERO_SLIDES.map((slide, idx) => (
                <img
                  key={slide.title}
                  src={slide.image}
                  alt={slide.alt}
                  className={`hero-img hero-slide-img ${idx === slideIdx ? 'active' : ''}`}
                />
              ))}
            </div>
            <div className="hero-float-card" key={activeSlide.title}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#FEF3C7', color: '#D97706', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Star size={20} fill="#F59E0B" color="#F59E0B" />
              </div>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: 14, color: '#142B4F' }}>
                  {activeSlide.rating} {activeSlide.title}
                </strong>
                <span style={{ fontSize: 12, color: '#64748B' }}>{activeSlide.subtitle}</span>
              </div>
            </div>
            <div className="hero-dots" aria-label="Service showcase slides">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  className={`hero-dot ${idx === slideIdx ? 'active' : ''}`}
                  aria-label={`Show ${s.title}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Category Circles Strip */}
      <section className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 28 }}>
          <h2 style={{ fontSize: 20 }}>Browse by Category</h2>
          <Link to="/categories" style={{ fontSize: 13.5, fontWeight: 600, color: '#2563EB' }}>All {categories.length} Categories →</Link>
        </div>
        <div className="cat-strip" style={{ paddingTop: 16 }}>
          {categories.slice(0, 12).map((cat) => {
            const Icon = ICON_MAP[cat.iconName] || Wrench;
            return (
              <Link key={cat.id} to={`/services?category=${cat.slug}`} className="cat-pill">
                <div className="cat-icon-circle"><Icon size={24} /></div>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#142B4F', textAlign: 'center' }}>{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Popular Services */}
      <section className="container" style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div>
            <h2 style={{ fontSize: 24 }}>Popular Services</h2>
            <p style={{ fontSize: 14, color: '#64748B' }}>Most booked home services in your area</p>
          </div>
          <Link to="/services" style={{ fontSize: 14, fontWeight: 600, color: '#2563EB' }}>View All →</Link>
        </div>

        <div className="grid-4">
          {popular.slice(0, 8).map((s) => <ServiceCard key={s.id} service={s} />)}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="container" style={{ marginTop: 48 }}>
        <div className="grid-3" style={{ marginBottom: 32 }}>
          <div className="card card-pad" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div className="kpi-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}><ShieldCheck size={22} /></div>
            <div>
              <h3 style={{ fontSize: 16, marginBottom: 4 }}>Verified Professionals</h3>
              <p style={{ fontSize: 13.5, color: '#64748B' }}>Every technician is identity-checked and skill-vetted before joining LocalService.</p>
            </div>
          </div>
          <div className="card card-pad" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div className="kpi-icon" style={{ background: '#DCFCE7', color: '#16A34A' }}><CheckCircle2 size={22} /></div>
            <div>
              <h3 style={{ fontSize: 16, marginBottom: 4 }}>Upfront GST Pricing</h3>
              <p style={{ fontSize: 13.5, color: '#64748B' }}>No hidden fees. Review complete pricing, apply coupons, and download PDF tax invoices.</p>
            </div>
          </div>
          <div className="card card-pad" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div className="kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}><Clock size={22} /></div>
            <div>
              <h3 style={{ fontSize: 16, marginBottom: 4 }}>Live Booking Tracking</h3>
              <p style={{ fontSize: 13.5, color: '#64748B' }}>Track every step from confirmation and technician assignment to completion.</p>
            </div>
          </div>
        </div>

        <div
          className="card"
          style={{
            background: 'linear-gradient(110deg, #142B4F 0%, #1E3A66 100%)',
            color: '#fff',
            padding: '40px 36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 20,
          }}
        >
          <div>
            <h2 style={{ color: '#fff', fontSize: 28, marginBottom: 6 }}>Your Local Service Partner</h2>
            <p style={{ color: '#CBD5E1', fontSize: 15 }}>
              Quality service, verified professionals, and 100% transparent invoices.
            </p>
          </div>
          <Link to="/services" className="btn btn-accent btn-lg">Book a Service Now</Link>
        </div>
      </section>
    </div>
  );
}

export function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(searchParams.get('q') || '');

  const activeCategory = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'popular';

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get('/services', {
      params: { categorySlug: activeCategory || undefined, q: searchParams.get('q') || undefined, sort, size: 24 },
    })
      .then((r) => setServices(r.data.data?.content || []))
      .catch(() => setServices([]))
      .finally(() => setLoading(false));
  }, [activeCategory, sort, searchParams]);

  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next);
  };

  return (
    <div>
      <div className="page-banner">
        <div className="container">
          <h1 style={{ color: '#fff', fontSize: 34, marginBottom: 6 }}>Our Services</h1>
          <p style={{ color: '#CBD5E1', fontSize: 15.5 }}>Choose from a wide range of verified professional home services.</p>
        </div>
      </div>

      <div className="container services-layout">
        {/* Left Category Sidebar matching Screen 2 */}
        <aside className="card card-pad" style={{ alignSelf: 'start' }}>
          <h4 style={{ marginBottom: 14, fontSize: 15 }}>Categories</h4>
          <div className="category-filter-list">
            <button
              onClick={() => updateParam('category', '')}
              className={`dash-nav-item ${!activeCategory ? 'active' : ''}`}
              style={{ border: 'none', textAlign: 'left', cursor: 'pointer', background: !activeCategory ? '#2563EB' : 'transparent' }}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => updateParam('category', c.slug)}
                className={`dash-nav-item ${activeCategory === c.slug ? 'active' : ''}`}
                style={{ border: 'none', textAlign: 'left', cursor: 'pointer', background: activeCategory === c.slug ? '#2563EB' : 'transparent' }}
              >
                {c.name}
              </button>
            ))}
          </div>
        </aside>

        <div>
          <div className="card" style={{ padding: 14, marginBottom: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <form
              onSubmit={(e) => { e.preventDefault(); updateParam('q', q.trim()); }}
              style={{ display: 'flex', flex: 1, gap: 8, minWidth: 220 }}
            >
              <input
                className="form-control"
                placeholder="Search services..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <button className="btn btn-primary" type="submit">Search</button>
            </form>
            <select
              className="form-control services-sort-select"
              style={{ minWidth: 160, width: 'auto', flex: '0 1 190px' }}
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
            >
              <option value="popular">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>

          {loading ? (
            <div className="grid-3">
              {[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="skeleton" style={{ height: 290 }} />)}
            </div>
          ) : services.length === 0 ? (
            <div className="card card-pad" style={{ textAlign: 'center', padding: 48 }}>
              <h3>No services found</h3>
              <p style={{ color: '#64748B', margin: '8px 0 16px' }}>Try clearing your search or selecting another category.</p>
              <button className="btn btn-outline" onClick={() => { setQ(''); setSearchParams({}); }}>Reset Filters</button>
            </div>
          ) : (
            <div className="grid-3">
              {services.map((s) => <ServiceCard key={s.id} service={s} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.data || [])).catch(() => {});
  }, []);

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Service Categories</h1>
      <p style={{ color: '#64748B', marginBottom: 24 }}>Browse all professional service categories offered by LocalService.</p>
      <div className="grid-3">
        {categories.map((cat) => (
          <Link key={cat.id} to={`/services?category=${cat.slug}`} className="card service-card">
            <img src={cat.imageUrl} alt={cat.name} className="service-card-img" />
            <div className="service-card-body">
              <h3 style={{ fontSize: 18, marginBottom: 6 }}>{cat.name}</h3>
              <p style={{ fontSize: 13, color: '#64748B', flex: 1 }}>{cat.description}</p>
              <span style={{ color: '#2563EB', fontWeight: 600, fontSize: 13, marginTop: 12 }}>Explore Services →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function SearchResultsPage() {
  return <ServicesPage />;
}

const TIME_SLOTS = ['09:00 AM - 11:00 AM', '11:00 AM - 01:00 PM', '02:00 PM - 04:00 PM', '04:00 PM - 06:00 PM'];

export function ServiceDetailsPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);

  useEffect(() => {
    api.get(`/services/${idOrSlug}`).then((r) => {
      const s = r.data.data;
      setService(s);
      api.get(`/reviews/service/${s.id}`).then((rr) => setReviews(rr.data.data || [])).catch(() => {});
    }).catch(() => {});
  }, [idOrSlug]);

  if (!service) {
    return <div className="container" style={{ padding: 40 }}><div className="skeleton" style={{ height: 360 }} /></div>;
  }

  const proceedBooking = () => {
    navigate(`/book/${service.id}?date=${selectedDate}&slot=${encodeURIComponent(selectedSlot)}`);
  };

  return (
    <div className="container" style={{ padding: '28px 20px' }}>
      <div style={{ fontSize: 13, color: '#64748B', marginBottom: 16 }}>
        <Link to="/">Home</Link> › <Link to="/services">Services</Link> › <strong>{service.name}</strong>
      </div>

      {/* Matches Screen 3 */}
      <div className="service-detail-grid">
        <div>
          <img
            src={service.imageUrl}
            alt={service.name}
            style={{ width: '100%', maxHeight: 340, height: 'auto', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 12, marginBottom: 20 }}
          />
          <div className="card card-pad" style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-info">{service.categoryName}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 600, color: '#F59E0B' }}>
                <Star size={14} fill="#F59E0B" /> {Number(service.averageRating || 4.8).toFixed(1)} ({service.reviewCount} reviews)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, color: '#64748B' }}>
                <Clock size={14} /> {service.durationMinutes} mins
              </span>
            </div>
            <h1 style={{ fontSize: 28, marginBottom: 10 }}>{service.name}</h1>
            <p style={{ fontSize: 22, fontWeight: 800, color: '#142B4F', marginBottom: 14 }}>
              ₹{service.basePrice} <span style={{ fontSize: 13, fontWeight: 500, color: '#64748B' }}>+ {service.taxRate}% GST</span>
            </p>
            <p style={{ color: '#475569', fontSize: 15, marginBottom: 18 }}>{service.description}</p>

            {service.highlights?.length > 0 && (
              <div className="highlights-grid">
                {service.highlights.map((h, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#142B4F' }}>
                    <CheckCircle2 size={17} color="#16A34A" /> {h}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <h3 style={{ marginBottom: 14 }}>Customer Reviews</h3>
            {reviews.length === 0 ? (
              <p style={{ color: '#64748B', fontSize: 14 }}>No customer reviews yet. Book this service and be the first to review!</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} style={{ borderBottom: '1px solid #F1F5F9', padding: '12px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <strong>{rev.customerName}</strong>
                    <span style={{ color: '#F59E0B', fontWeight: 600 }}>{'★'.repeat(rev.rating)}</span>
                  </div>
                  <p style={{ fontSize: 14, color: '#475569' }}>{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sticky Book Service Card */}
        <aside className="card card-pad service-detail-sticky">
          <h3 style={{ fontSize: 19, marginBottom: 16 }}>Book Service</h3>
          <div className="form-group">
            <label className="form-label">Select Date</label>
            <input
              type="date"
              className="form-control"
              min={new Date().toISOString().split('T')[0]}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Select Time Slot</label>
            <div className="grid-2" style={{ gap: 8 }}>
              {TIME_SLOTS.map((slot) => (
                <button
                  type="button"
                  key={slot}
                  onClick={() => setSelectedSlot(slot)}
                  className="btn btn-sm"
                  style={{
                    border: selectedSlot === slot ? '2px solid #2563EB' : '1px solid #CBD5E1',
                    background: selectedSlot === slot ? '#EFF6FF' : '#fff',
                    color: '#142B4F',
                    fontSize: 12,
                  }}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <button onClick={proceedBooking} className="btn btn-accent btn-lg btn-block" style={{ marginTop: 8 }}>
            Book Now — ₹{service.basePrice}
          </button>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #E2E8F0', fontSize: 13, color: '#64748B' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <ShieldCheck size={16} color="#2563EB" /> Verified &amp; background-checked experts
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Phone size={16} color="#2563EB" /> Need Help? Call +91 98765 43210
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post('/support/contact', form);
      showToast('Support message sent! We will reply shortly.', 'success');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch {
      showToast('Could not send message. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container" style={{ padding: '36px 20px', maxWidth: 880 }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Contact &amp; Support</h1>
      <p style={{ color: '#64748B', marginBottom: 24 }}>Have a question about a booking, payment, or refund? Reach out to our support desk.</p>
      <div className="grid-2">
        <form onSubmit={submit} className="card card-pad">
          <div className="form-group">
            <label className="form-label">Your Name</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Subject</label>
            <input className="form-control" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Message</label>
            <textarea rows={4} className="form-control" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <button disabled={sending} className="btn btn-primary btn-block">{sending ? 'Sending...' : 'Send Message'}</button>
        </form>

        <div className="card card-pad" style={{ alignSelf: 'start' }}>
          <h3 style={{ marginBottom: 14 }}>Direct Channels</h3>
          <p style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 14 }}><Phone size={17} color="#2563EB" /> +91 98765 43210 (9 AM – 8 PM)</p>
          <p style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 14 }}><Mail size={17} color="#2563EB" /> support@localservice.com</p>
          <p style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}><MapPin size={17} color="#2563EB" /> Mumbai, Maharashtra, India</p>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="container" style={{ padding: '36px 20px', maxWidth: 820 }}>
      <div className="card card-pad">
        <h1 style={{ fontSize: 28, marginBottom: 6 }}>Terms &amp; Conditions</h1>
        <p style={{ color: '#64748B', fontSize: 13, marginBottom: 20 }}>Last updated: 2026</p>
        <h3 style={{ marginBottom: 8 }}>1. Service Booking</h3>
        <p style={{ color: '#475569', marginBottom: 16 }}>
          By booking a service on LocalService, you agree to provide accurate address and contact details and ensure safe access for the assigned technician during the chosen slot.
        </p>
        <h3 style={{ marginBottom: 8 }}>2. Cancellation &amp; Refund Policy</h3>
        <ul style={{ paddingLeft: 20, color: '#475569', marginBottom: 16 }}>
          <li>More than 24 hours before appointment: 100% refund eligibility.</li>
          <li>Between 12 and 24 hours before appointment: Configurable partial cancellation fee (default 25%).</li>
          <li>Less than 12 hours before appointment: Late cancellation fee (default 50%).</li>
          <li>After provider assignment: Applicable assignment fee rules apply.</li>
          <li>Once service is in progress: Customer self-cancellation is not permitted.</li>
        </ul>
        <h3 style={{ marginBottom: 8 }}>3. Service Guarantee &amp; Payments</h3>
        <p style={{ color: '#475569' }}>
          All online payments are securely processed via Razorpay. Bookings are confirmed only after backend cryptographic verification. Tax invoices are generated automatically upon verified payment.
        </p>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="container" style={{ padding: '36px 20px', maxWidth: 820 }}>
      <div className="card card-pad">
        <h1 style={{ fontSize: 28, marginBottom: 12 }}>Privacy Policy</h1>
        <p style={{ color: '#475569', marginBottom: 14 }}>
          LocalService respects your privacy. We collect only the information needed to fulfill your service bookings — name, email, phone number, and service address.
        </p>
        <p style={{ color: '#475569', marginBottom: 14 }}>
          Authentication tokens are stored exclusively in secure HttpOnly cookies and are never exposed to client-side JavaScript or localStorage. Payment card and UPI details are handled directly by Razorpay and never touch our servers.
        </p>
        <p style={{ color: '#475569' }}>
          Your bookings, invoices, and personal addresses are protected by strict backend ownership verification.
        </p>
      </div>
    </div>
  );
}
