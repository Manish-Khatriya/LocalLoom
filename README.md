# LocalService — Enterprise Local Service Marketplace

A modern, full-stack, production-oriented **Local Service Marketplace** with separate Customer and Admin React applications communicating with a shared Spring Boot REST API and MySQL 8 database.

---

## Architecture & Ports

| Module | Technology | URL / Port |
| --- | --- | --- |
| **Customer Frontend** | React 18, Vite, React Router v6, Axios, Lucide | `http://localhost:5173` |
| **Admin Panel** | React 18, Vite, React Router v6, Recharts, Lucide | `http://localhost:5174` |
| **Backend API** | Java 17 LTS, Spring Boot 3.4.3, Spring Security, JPA, Flyway | `http://localhost:8080/api` |
| **Database** | MySQL 8+ (Flyway schema migrations) | `localhost:3306` |
| **Swagger / OpenAPI** | springdoc-openapi | `http://localhost:8080/api/swagger-ui.html` |

---

## Key Features

- **Clean Light-Mode UI**: Deep Navy (`#142B4F`), Royal Blue (`#2563EB`), Warm Orange (`#F59E0B`), and Off-White (`#F8FAFC`) design system with Plus Jakarta Sans & Inter typography.
- **Enterprise Authentication & Security**:
  - JWT Access & Refresh Tokens stored exclusively in **HttpOnly cookies** (never in `localStorage`).
  - Automatic refresh token rotation with SHA-256 token hashing in MySQL.
  - BCrypt password hashing (strength 12), login attempt throttling, password reset flow, CSRF protection (`X-XSRF-TOKEN`), RBAC (`CUSTOMER`, `ADMIN`, `PROVIDER`), and strict backend resource ownership checks.
- **Complete 17-Step Booking Workflow**:
  - Service browsing, category filtering, search, sorting, date/slot selection, saved addresses, coupon validation, GST calculation, and double-booking prevention.
  - Full lifecycle statuses (`PENDING_PAYMENT` → `CONFIRMED` → `PROVIDER_ASSIGNED` → `ACCEPTED` → `ON_THE_WAY` → `IN_PROGRESS` → `COMPLETED`, plus `CANCELLED`, `PAYMENT_FAILED`, `REJECTED`, `REFUND_PENDING`, `REFUNDED`) with timestamped status history timeline.
- **Official Razorpay Test Mode Integration**:
  - Backend order creation using `razorpay-java`, frontend Razorpay Checkout SDK (only public `RAZORPAY_KEY_ID` exposed), constant-time HMAC-SHA256 signature verification, raw-body webhook signature verification, and idempotent callback processing.
- **Configurable Cancellation & Refund System**:
  - Dynamic policy windows (>24h full refund, 12–24h partial fee, <12h late fee, post-assignment rule, blocked after service starts) editable in Admin Settings.
- **Branded PDF Tax Invoices**:
  - Generated on the backend with OpenPDF with strict customer/admin authorization checks.
- **HTML Email Notifications**:
  - Async Thymeleaf HTML emails with retry handling so email failures never roll back a verified payment or confirmed booking.
- **Full Admin Panel (20 Routes)**:
  - Real database analytics dashboard (revenue, bookings, category charts), user/service/category/provider/booking/payment/refund/invoice/review/coupon/notification/audit-log/settings management.

---

## Folder Structure

```text
LocalLoom/
├── backend/                 # Spring Boot 3.4.3 REST API (Java 17 LTS)
│   ├── src/main/java/com/localservice/
│   │   ├── admin/           # Dashboard analytics, user mgmt, settings
│   │   ├── audit/           # Audit logging
│   │   ├── booking/         # Booking workflow, cancellation, reviews
│   │   ├── catalog/         # Categories, services, coupons
│   │   ├── common/          # ApiResponse, PageResponse
│   │   ├── config/          # CORS, OpenAPI, DataInitializer, AppProperties
│   │   ├── exception/       # GlobalExceptionHandler, ApiException
│   │   ├── invoice/         # OpenPDF tax invoice generator & controller
│   │   ├── notification/    # In-app notifications & async SMTP EmailService
│   │   ├── payment/         # Razorpay orders, verification, webhooks, refunds
│   │   ├── provider/        # Providers & availability
│   │   ├── security/        # Spring Security, JWT, HttpOnly cookies, throttling
│   │   └── user/            # Users, roles, addresses, tokens
│   └── src/main/resources/
│       ├── application.yml
│       ├── db/migration/    # V1__init_schema.sql, V2__seed_data.sql
│       └── templates/email/ # notification.html
├── customer-frontend/       # Customer React App (Port 5173 — 30 routes)
├── admin-frontend/          # Admin React App (Port 5174 — 20 routes)
├── docker-compose.yml
├── .env.example
└── .gitignore
```

---

## Quick Start (Local Development)

### 1. Environment Variables
Copy `.env.example` to `.env` and fill in your local MySQL password, JWT secret, and Razorpay Test Mode credentials:

```bash
cp .env.example .env
```

> **Reusing your existing Razorpay Test Mode keys**: Set `RAZORPAY_MODE=TEST`, `RAZORPAY_KEY_ID=rzp_test_...`, `RAZORPAY_KEY_SECRET=...`, and `RAZORPAY_WEBHOOK_SECRET=...` in your environment before starting the backend.

### 2. Start MySQL 8
Ensure MySQL 8 is running on `localhost:3306`. The backend automatically creates `localservice_db` and applies Flyway migrations `V1__init_schema.sql` and `V2__seed_data.sql`.

### 3. Run Spring Boot Backend (Port 8080)
```bash
cd backend
mvn spring-boot:run
```
Swagger UI: `http://localhost:8080/api/swagger-ui.html`

### 4. Run Customer Frontend (Port 5173)
```bash
cd customer-frontend
npm install
npm run dev
```

### 5. Run Admin Frontend (Port 5174)
```bash
cd admin-frontend
npm install
npm run dev
```

### Demo Accounts (Seeded Automatically for Local Dev)
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@localservice.com` | `Admin@123` |
| **Customer** | `customer@localservice.com` | `Customer@123` |
| **Provider** | `rohit.provider@localservice.com` | `Provider@123` |

*(Change or disable seeded demo accounts before deploying to production.)*

---

## Running Tests

```bash
# Backend JUnit 5 + Mockito + MockMvc integration tests (uses in-memory H2)
cd backend
mvn test

# Frontend production builds
cd customer-frontend && npm run build
cd admin-frontend && npm run build
```

---

## Docker Setup

```bash
docker compose up --build
```
- Customer App: `http://localhost:5173`
- Admin Panel: `http://localhost:5174`
- Backend API: `http://localhost:8080/api`

---

## GitHub Security Checklist (Before Pushing)

1. Verify `.env` and `application-local.*` are **not** tracked (`git status`).
2. Never hardcode `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `DB_PASSWORD`, `MAIL_PASSWORD`, or `JWT_SECRET` in source files.
3. Scan the repository for accidental secrets before pushing:
   ```bash
   git grep -E "(rzp_live_|rzp_test_[A-Za-z0-9]{10,}|BEGIN RSA PRIVATE KEY|MAIL_PASSWORD=[^y])" || echo "Clean"
   ```
4. If a real secret was ever committed to Git history, **immediately rotate the credential** in Razorpay/SMTP/DB — deleting it in a later commit does not remove it from Git history.
5. In production, set `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=Strict` (or `None` across HTTPS subdomains), use a 256-bit+ random `JWT_SECRET`, and switch `RAZORPAY_MODE=LIVE` only with live keys stored in your deployment secret manager.
