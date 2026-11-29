-- ==========================================================
-- LocalService Marketplace - V2 Safe Demo Seed Data
-- ==========================================================

INSERT INTO roles (name) VALUES ('CUSTOMER'), ('ADMIN'), ('PROVIDER');

-- Default Platform Settings (Cancellation Policies & Marketplace Info)
INSERT INTO platform_settings (setting_key, setting_value, description) VALUES
('cancellation.free_window_hours', '24', 'Hours before appointment eligible for 100% refund'),
('cancellation.partial_window_hours', '12', 'Hours before appointment eligible for partial refund'),
('cancellation.partial_fee_percent', '25', 'Cancellation fee percentage between 12h and 24h'),
('cancellation.late_fee_percent', '50', 'Cancellation fee percentage under 12h'),
('cancellation.after_provider_assigned_fee', '100', 'Flat fee (INR) when cancelling after provider is assigned'),
('marketplace.support_phone', '+91 98765 43210', 'Customer support phone number'),
('marketplace.support_email', 'support@localservice.com', 'Customer support email'),
('marketplace.gst_rate', '18', 'Default GST percentage');

-- Service Categories
INSERT INTO service_categories (name, slug, description, icon_name, image_url, display_order, active) VALUES
('Plumbing', 'plumbing', 'Leak repairs, pipe installations, bathroom fittings and drainage solutions.', 'Wrench', 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80', 1, TRUE),
('Electrician', 'electrician', 'Wiring, switchboard installation, fan/light repairs and safety inspections.', 'Zap', 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80', 2, TRUE),
('Home Cleaning', 'home-cleaning', 'Deep home cleaning, kitchen sanitization, sofa and bathroom cleaning.', 'Sparkles', 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80', 3, TRUE),
('AC Repair', 'ac-repair', 'Split and window AC servicing, gas refilling, installation and cooling diagnostics.', 'Wind', 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=800&q=80', 4, TRUE),
('Painting', 'painting', 'Interior and exterior wall painting, texture finishes and waterproofing.', 'PaintRoller', 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=800&q=80', 5, TRUE),
('Carpentry', 'carpentry', 'Furniture repair, door locks, hinges, shelving and custom woodwork.', 'Hammer', 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80', 6, TRUE);

-- Services
INSERT INTO services (category_id, name, slug, short_description, description, base_price, tax_rate, duration_minutes, image_url, highlights, popular, active, average_rating, review_count) VALUES
(4, 'AC Repair & Servicing', 'ac-repair-servicing', 'Keep your cool with thorough AC diagnostics and jet-pump cleaning.', 'Complete split/window AC inspection, indoor coil foam-jet cleaning, drain pipe clearing, cooling check and filter wash by certified technicians.', 499.00, 18.00, 60, 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=80', 'Certified Technicians|90-Day Service Warranty|Same Day Service|Transparent Pricing', TRUE, TRUE, 4.80, 12),
(4, 'AC Gas Refill & Leak Check', 'ac-gas-refill', 'Complete refrigerant top-up with pressure leak testing.', 'Full pressure testing for copper coil leaks, vacuuming, and eco-friendly R32/R410A refrigerant refill for optimal cooling performance.', 1899.00, 18.00, 90, 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=900&q=80', 'Genuine Refrigerant|Leak Detection Included|60-Day Cooling Warranty', FALSE, TRUE, 4.70, 8),
(2, 'Electrician Visit & Inspection', 'electrician-visit', 'Safe & reliable electrical fault finding and minor repairs.', 'Qualified electrician visit for switchboard repair, MCB tripping diagnostics, ceiling fan installation, or lighting fixture troubleshooting.', 299.00, 18.00, 45, 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80', 'Licensed Electricians|Safety Tested Tools|Upfront Spare Estimates', TRUE, TRUE, 4.85, 19),
(2, 'Ceiling Fan & Chandelier Installation', 'fan-chandelier-installation', 'Precision mounting, wiring and balancing for fans and lights.', 'Professional installation of ceiling fans, exhaust fans, or decorative light fixtures including regulator setup and load testing.', 449.00, 18.00, 60, 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=900&q=80', 'Zero Wall Damage|Safety Harnessing|30-Day Fitment Warranty', FALSE, TRUE, 4.75, 10),
(1, 'Plumbing Repair & Leak Fix', 'plumbing-leak-fix', 'Fix it right — taps, pipes, flush tanks and sink blockages.', 'Quick resolution for leaking faucets, clogged washbasins, toilet flush repairs, and concealed pipe joint sealing.', 299.00, 18.00, 45, 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=900&q=80', 'Verified Plumbers|Clean Post-Job Finish|Genuine Fittings', TRUE, TRUE, 4.70, 15),
(1, 'Bathroom Fittings Installation', 'bathroom-fittings-install', 'Install showers, mixers, geysers and vanity sinks cleanly.', 'End-to-end installation of overhead rain showers, wall mixers, health faucets, and water heater inlet/outlet connections.', 699.00, 18.00, 90, 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80', 'Leak-Proof Sealing|Precision Alignment|60-Day Workmanship Warranty', FALSE, TRUE, 4.80, 7),
(3, 'Full Home Deep Cleaning', 'home-deep-cleaning', 'Sparkling clean rooms, kitchen, bathrooms and balconies.', 'Intensive multi-stage deep cleaning using hospital-grade eco-safe disinfectants, vacuuming, floor scrubbing, and cobweb removal.', 1499.00, 18.00, 180, 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80', '2-Person Trained Crew|Eco-Safe Chemicals|Equipment Included', TRUE, TRUE, 4.90, 24),
(3, 'Kitchen & Chimney Deep Clean', 'kitchen-chimney-cleaning', 'Degrease tiles, countertops, exhaust and modular cabinets.', 'Heavy-duty oil and grease removal for kitchen tiles, hob, sink, cabinets and chimney baffle filters.', 899.00, 18.00, 120, 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80', 'Food-Safe Degreasers|Zero Scratch Cleaning|Same Day Slot', FALSE, TRUE, 4.85, 11),
(5, 'Interior Room Painting', 'interior-room-painting', 'Fresh look with smooth putty, primer and premium emulsion.', 'Professional wall preparation, masking of furniture, two coats of low-VOC washable emulsion paint, and post-paint cleanup.', 2499.00, 18.00, 240, 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=900&q=80', 'Furniture Masking Included|Laser-Straight Edges|1-Year Finish Support', TRUE, TRUE, 4.78, 9),
(6, 'Carpentry & Furniture Repair', 'carpentry-furniture-repair', 'Build better — door locks, hinges, wardrobes and shelves.', 'Skilled carpenter visit for door alignment, smart lock installation, drawer channels, bed creak repair and wall shelf mounting.', 399.00, 18.00, 60, 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80', 'Precision Power Tools|Clean Dust-Free Work|Experienced Carpenters', TRUE, TRUE, 4.82, 14);

-- Sample Verified Providers
INSERT INTO providers (full_name, email, phone, bio, experience_years, city, avatar_url, available, verified, average_rating, completed_jobs) VALUES
('Rohit Sharma', 'rohit.provider@localservice.com', '+91 98111 22334', 'Senior HVAC & AC repair specialist with 7+ years of residential service experience.', 7, 'Mumbai', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80', TRUE, TRUE, 4.85, 128),
('Vikram Patel', 'vikram.provider@localservice.com', '+91 98222 33445', 'Licensed master electrician specializing in home wiring, inverters and smart switches.', 9, 'Mumbai', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80', TRUE, TRUE, 4.90, 164),
('Suresh Nair', 'suresh.provider@localservice.com', '+91 98333 44556', 'Expert plumber for concealed piping, bathroom fittings and rapid leak diagnostics.', 6, 'Mumbai', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80', TRUE, TRUE, 4.78, 95),
('Anita Deshmukh', 'anita.provider@localservice.com', '+91 98444 55667', 'Lead home hygiene and deep cleaning supervisor trained in eco-safe sanitization.', 5, 'Mumbai', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80', TRUE, TRUE, 4.92, 142),
('Rajesh Verma', 'rajesh.provider@localservice.com', '+91 98555 66778', 'Master carpenter and interior painter with attention to clean detail and finishes.', 8, 'Mumbai', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80', TRUE, TRUE, 4.80, 110);

INSERT INTO provider_services (provider_id, category_id) VALUES
(1, 4), (1, 2),
(2, 2), (2, 4),
(3, 1),
(4, 3),
(5, 5), (5, 6);

-- Sample Coupons
INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, used_count, valid_from, valid_until, active) VALUES
('WELCOME100', 'Flat Rs. 100 off on your first booking above Rs. 399', 'FIXED', 100.00, 399.00, 100.00, 500, 0, CURRENT_TIMESTAMP, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 365 DAY), TRUE),
('SAVE15', '15% off up to Rs. 300 on orders above Rs. 799', 'PERCENTAGE', 15.00, 799.00, 300.00, 300, 0, CURRENT_TIMESTAMP, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 365 DAY), TRUE);
