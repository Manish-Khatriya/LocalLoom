-- ==========================================================
-- LocalService Marketplace - V3 Expanded Categories & Services
-- ==========================================================

-- 6 New Service Categories (Total: 12 Categories)
INSERT IGNORE INTO service_categories (name, slug, description, icon_name, image_url, display_order, active) VALUES
('Appliance Repair', 'appliance-repair', 'Washing machine, refrigerator, microwave and TV repair at home.', 'Cpu', 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=800&q=80', 7, TRUE),
('Pest Control', 'pest-control', 'Odorless gel & herbal treatments for cockroaches, termites and ants.', 'ShieldAlert', 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=800&q=80', 8, TRUE),
('Salon & Grooming', 'salon-grooming', 'Certified beauticians and stylists for salon services at your doorstep.', 'Scissors', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80', 9, TRUE),
('RO & Water Purifier', 'ro-water-purifier', 'RO filter change, UV/UF membrane servicing and new purifier installation.', 'Droplets', 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80', 10, TRUE),
('CCTV & Smart Home', 'cctv-smart-home', 'HD CCTV camera setup, smart door locks, Wi-Fi doorbells and home security.', 'Camera', 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=800&q=80', 11, TRUE),
('Gardening & Lawn', 'gardening-lawn', 'Balcony garden setup, lawn mowing, pruning and seasonal plant care.', 'Trees', 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80', 12, TRUE);

-- 14 New Services across New & Existing Categories (Total: 24 Services)
INSERT IGNORE INTO services (category_id, name, slug, short_description, description, base_price, tax_rate, duration_minutes, image_url, highlights, popular, active, average_rating, review_count) VALUES
((SELECT id FROM service_categories WHERE slug = 'appliance-repair'),
 'Washing Machine Repair & Service', 'washing-machine-repair', 'Front-load & top-load drum, drain pump and spin issue diagnostics.',
 'Complete troubleshooting for drainage blockages, excessive vibration, motor faults, PCB issues and inlet valve leaks for all major brands.',
 349.00, 18.00, 60, 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=900&q=80',
 'All Major Brands|Genuine Spare Parts|90-Day Repair Warranty|Same Day Visit', TRUE, TRUE, 4.84, 18),

((SELECT id FROM service_categories WHERE slug = 'appliance-repair'),
 'Refrigerator Cooling & Gas Repair', 'refrigerator-repair', 'Single/double door fridge cooling fix, thermostat & compressor check.',
 'Expert diagnosis for weak cooling, ice buildup, door gasket replacement, relay/thermostat issues and refrigerant charging.',
 399.00, 18.00, 60, 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?auto=format&fit=crop&w=900&q=80',
 'Certified Appliance Tech|Upfront Spare Quote|90-Day Warranty', FALSE, TRUE, 4.79, 13),

((SELECT id FROM service_categories WHERE slug = 'appliance-repair'),
 'Microwave & Oven Repair', 'microwave-oven-repair', 'Heating failure, turntable, touch panel and magnetron servicing.',
 'Fast doorstep diagnostics and repair for solo, grill and convection microwaves including magnetron, diode and touchpad issues.',
 299.00, 18.00, 45, 'https://images.unsplash.com/photo-1585659722983-3a675dabf23d?auto=format&fit=crop&w=900&q=80',
 'Safety Tested|Genuine Components|60-Day Warranty', FALSE, TRUE, 4.76, 9),

((SELECT id FROM service_categories WHERE slug = 'pest-control'),
 'General Pest Control (Cockroach & Ant)', 'general-pest-control', 'Odorless gel baiting and safe herbal spray for kitchen & rooms.',
 'Child- and pet-safe odorless gel treatment for cockroaches, ants and crawling insects covering kitchen cabinets, bathrooms and drains.',
 799.00, 18.00, 90, 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=900&q=80',
 'No Need to Vacate Home|Odorless Safe Gel|90-Day Protection Guarantee', TRUE, TRUE, 4.88, 21),

((SELECT id FROM service_categories WHERE slug = 'pest-control'),
 'Anti-Termite Wood Treatment', 'anti-termite-treatment', 'Targeted drill-fill-seal termite barrier for furniture & walls.',
 'Long-lasting anti-termite chemical barrier protecting wooden wardrobes, door frames, modular kitchens and wall skirtings.',
 1999.00, 18.00, 150, 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
 'Government-Approved Chemicals|1-Year Warranty|Minimal Mess', FALSE, TRUE, 4.82, 11),

((SELECT id FROM service_categories WHERE slug = 'salon-grooming'),
 'Men''s Haircut & Beard Grooming', 'mens-haircut-grooming', 'Professional haircut, beard styling and relaxing head massage at home.',
 'Hygienic doorstep grooming using sanitized tools, disposable capes and salon-grade styling products by experienced barbers.',
 349.00, 18.00, 45, 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
 'Sanitized Tools|Disposable Cape & Towel|Mess-Free Cleanup', TRUE, TRUE, 4.91, 27),

((SELECT id FROM service_categories WHERE slug = 'salon-grooming'),
 'Women''s Classic Facial & Cleanup', 'womens-facial-cleanup', 'Deep cleansing, exfoliation, massage and hydrating glow mask at home.',
 'Relaxing salon-grade facial treatment tailored to your skin type using authentic branded mono-dose skincare kits.',
 899.00, 18.00, 75, 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=80',
 'Branded Sealed Kits|Trained Female Beauticians|100% Hygienic', FALSE, TRUE, 4.93, 19),

((SELECT id FROM service_categories WHERE slug = 'ro-water-purifier'),
 'RO Water Purifier Servicing & TDS Check', 'ro-purifier-servicing', 'Filter cleaning, TDS calibration and leak inspection for pure water.',
 'Complete RO+UV purifier maintenance including sediment/carbon filter check, tank sanitization, membrane pressure test and TDS reading.',
 399.00, 18.00, 45, 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=900&q=80',
 'Digital TDS Testing|Tank Sanitization|Compatible With All RO Brands', FALSE, TRUE, 4.85, 16),

((SELECT id FROM service_categories WHERE slug = 'ro-water-purifier'),
 'RO Installation / Uninstallation', 'ro-installation', 'Clean wall-mounting, inlet valve setup and waste pipe routing.',
 'End-to-end wall mounting, diverter valve connection, electrical check and initial flush for your new or relocated RO purifier.',
 549.00, 18.00, 60, 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
 'Leak-Free Connections|Clean Drilling|30-Day Fitment Warranty', FALSE, TRUE, 4.80, 10),

((SELECT id FROM service_categories WHERE slug = 'cctv-smart-home'),
 'CCTV Camera Installation (2 Cameras)', 'cctv-installation-2cam', 'HD camera mounting, DVR/Wi-Fi setup and mobile app live-view config.',
 'Professional installation of 2 indoor/outdoor CCTV cameras with concealed cabling, angle optimization and phone app alerts setup.',
 1299.00, 18.00, 120, 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=900&q=80',
 'Mobile Live-View Setup|Neat Concealed Wiring|Security Specialists', TRUE, TRUE, 4.87, 14),

((SELECT id FROM service_categories WHERE slug = 'cctv-smart-home'),
 'Smart Digital Door Lock Installation', 'smart-door-lock-install', 'Precision wood/metal door mortise cut and fingerprint/PIN lock setup.',
 'Expert carpenter & smart-tech installation for biometric, RFID and Wi-Fi smart door locks with full user onboarding.',
 999.00, 18.00, 90, 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80',
 'Zero Door Damage|App & Fingerprint Setup|60-Day Fitment Support', FALSE, TRUE, 4.86, 8),

((SELECT id FROM service_categories WHERE slug = 'gardening-lawn'),
 'Balcony & Home Garden Maintenance', 'balcony-garden-maintenance', 'Pruning, repotting, organic fertilizing and pest-free plant care.',
 'Experienced gardener visit for soil aeration, organic manure top-up, dead-leaf pruning, pot cleanup and watering schedule advice.',
 499.00, 18.00, 90, 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80',
 'Organic Plant Care|Clean Balcony After Work|Trained Gardeners', FALSE, TRUE, 4.83, 12),

((SELECT id FROM service_categories WHERE slug = 'home-cleaning'),
 'Sofa & Carpet Shampoo Cleaning', 'sofa-carpet-cleaning', 'Deep fabric extraction to remove stains, dust mites and odors.',
 'Commercial vacuuming followed by foam-shampoo brushing and wet extraction for 3- to 5-seater sofas and area rugs.',
 699.00, 18.00, 90, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80',
 'Fabric-Safe Shampoos|Fast Drying|Odor & Allergen Removal', FALSE, TRUE, 4.89, 20),

((SELECT id FROM service_categories WHERE slug = 'painting'),
 'Waterproofing & Damp Wall Treatment', 'waterproofing-damp-wall', 'Anti-fungal scraping, crack filling and elastomeric waterproof coat.',
 'Targeted seepage treatment for damp interior walls and ceilings including putty repair, primer and 2-coat waterproof membrane.',
 1999.00, 18.00, 180, 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=80',
 'Moisture Meter Check|Anti-Fungal Sealant|Long-Lasting Protection', FALSE, TRUE, 4.81, 11);

-- 2 Additional Specialist Providers for New Categories
INSERT IGNORE INTO providers (full_name, email, phone, bio, experience_years, city, avatar_url, available, verified, average_rating, completed_jobs) VALUES
('Karan Mehta', 'karan.provider@localservice.com', '+91 98666 77889', 'Appliance repair, RO water purifier & smart home CCTV specialist.', 6, 'Mumbai', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80', TRUE, TRUE, 4.88, 105),
('Pooja Kulkarni', 'pooja.provider@localservice.com', '+91 98777 88990', 'Certified salon beautician and residential hygiene & pest control lead.', 5, 'Mumbai', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80', TRUE, TRUE, 4.91, 134);

INSERT IGNORE INTO provider_services (provider_id, category_id)
SELECT p.id, c.id FROM providers p JOIN service_categories c
WHERE p.email = 'karan.provider@localservice.com' AND c.slug IN ('appliance-repair', 'ro-water-purifier', 'cctv-smart-home');

INSERT IGNORE INTO provider_services (provider_id, category_id)
SELECT p.id, c.id FROM providers p JOIN service_categories c
WHERE p.email = 'pooja.provider@localservice.com' AND c.slug IN ('salon-grooming', 'pest-control', 'gardening-lawn');
