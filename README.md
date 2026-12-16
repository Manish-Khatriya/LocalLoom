# LocalService (LocalLoom)

A full-stack local service booking platform with separate Customer and Admin React apps backed by a single Spring Boot REST API and MySQL 8 database.

## Overview

The repository is split into three independent modules:

- `backend/` — Spring Boot 3.4.3 REST API (Java 17, Spring Security, JPA/Hibernate, Flyway)
- `customer-frontend/` — Customer web app (React 18, Vite, React Router) — port `5173`
- `admin-frontend/` — Admin panel (React 18, Vite, React Router, Recharts) — port `5174`

## Features

**Customer App**
- Browse and search 12 service categories and 24 home services with sorting and category filters
- Service detail pages with date/time slot selection, reviews, and GST price breakdown
- Multi-step booking flow with saved addresses, coupon validation, and double-booking prevention
- Payment checkout supporting Razorpay (UPI, Cards, Net Banking, Wallets) with server-side HMAC-SHA256 verification and webhook support, plus Pay After Service (COD)
- Live booking status timeline (`PENDING_PAYMENT` -> `CONFIRMED` -> `PROVIDER_ASSIGNED` -> `ACCEPTED` -> `ON_THE_WAY` -> `IN_PROGRESS` -> `COMPLETED`)
- Booking rescheduling, policy-based cancellation, customer reviews, notifications, and downloadable PDF tax invoices
- Responsive layout across desktop, tablet, and mobile

**Admin Panel**
- Dashboard with revenue trends (3d / 7d / 30d / 6m / 1y), category breakdown, and recent activity logs
- Booking management with search, status/date filters, provider assignment (availability-checked), and workflow status updates
- Customer management (search, suspend/activate, delete), provider management, and service/category/coupon CRUD
- Payment tracking, manual refund approval/rejection via Razorpay API, invoice downloads, review moderation, audit logs, and configurable cancellation policies

**Security & Backend**
- JWT access and refresh tokens stored in `HttpOnly` cookies (isolated cookies for Customer and Admin sessions; no tokens in `localStorage`)
- Refresh token rotation with SHA-256 hashing, BCrypt password hashing, login attempt throttling, and CSRF protection (`X-XSRF-TOKEN`)
- Role-based access control (`CUSTOMER`, `ADMIN`, `PROVIDER`) and per-resource ownership checks on bookings and invoices
- Async Thymeleaf HTML emails via SMTP with retry handling
- Flyway database migrations (`V1` schema, `V2` base seed data, `V3` expanded catalog) and Swagger UI at `/api/swagger-ui.html`

## Tech Stack

- **Backend:** Java 17, Spring Boot 3.4.3, Spring Security, Spring Data JPA, Flyway, MySQL 8, JJWT, Razorpay Java SDK, OpenPDF, Spring Mail, springdoc-openapi
- **Frontend:** React 18, Vite 6, React Router 6, Axios, Lucide React, Recharts
- **Testing & Ops:** JUnit 5, Mockito, MockMvc, H2 (test profile), Docker, Docker Compose

## Project Structure

```text
LocalLoom/
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/localservice/
│       │   ├── admin/          # dashboard stats, user management, settings
│       │   ├── audit/          # audit logging
│       │   ├── booking/        # booking lifecycle, cancellations, reviews
│       │   ├── catalog/        # categories, services, coupons
│       │   ├── common/         # shared response wrappers
│       │   ├── config/         # CORS, OpenAPI, properties, data initializer
│       │   ├── exception/      # global exception handler
│       │   ├── invoice/        # OpenPDF invoice generation
│       │   ├── notification/   # in-app notifications & SMTP email service
│       │   ├── payment/        # Razorpay orders, verification, webhooks, refunds
│       │   ├── provider/       # providers & availability
│       │   ├── security/       # JWT, cookies, CSRF, auth endpoints
│       │   └── user/           # users, roles, addresses, tokens
│       ├── main/resources/
│       │   ├── application.yml
│       │   ├── db/migration/   # V1, V2, V3 Flyway SQL migrations
│       │   └── templates/email/
│       └── test/               # integration and security tests
├── customer-frontend/          # customer UI (port 5173)
├── admin-frontend/             # admin UI (port 5174)
├── docker-compose.yml
├── .env.example
└── .gitignore
```

## Local Setup

### Prerequisites
- Java 17+ and Maven 3.9+
- Node.js 20+
- MySQL 8+

### 1. Environment Variables
Copy the template files and fill in your local credentials:

```bash
cp .env.example .env
cp customer-frontend/.env.example customer-frontend/.env
cp admin-frontend/.env.example admin-frontend/.env
```

Never commit `.env` files. All `.env*` files except `.env.example` are ignored in `.gitignore`.

### 2. Run Backend
Make sure MySQL is running. Flyway will create tables and run `V1`–`V3` migrations on startup.

```bash
cd backend
mvn spring-boot:run
```

- API base: `http://localhost:8081/api` (or `SERVER_PORT` from `.env`)
- Swagger UI: `http://localhost:8081/api/swagger-ui.html`
- Health check: `http://localhost:8081/api/actuator/health`

### 3. Run Frontends

```bash
# Customer app (http://localhost:5173)
cd customer-frontend
npm install
npm run dev

# Admin panel (http://localhost:5174)
cd admin-frontend
npm install
npm run dev
```

### Demo Accounts (when `SEED_DEMO_DATA=true`)
- Customer: `customer@localservice.com` / `Customer@123`
- Admin: `admin@localservice.com` / `Admin@123`
- Provider: `rohit.provider@localservice.com` / `Provider@123`

Keep `SEED_DEMO_DATA=false` in production and set `ADMIN_EMAIL` and `ADMIN_PASSWORD` instead.

## Tests & Builds

```bash
# Backend tests (runs against in-memory H2)
cd backend && mvn test

# Frontend production builds
cd customer-frontend && npm run build
cd admin-frontend && npm run build
```

## Docker

```bash
docker compose up --build
```

Services will be available on `5173` (customer), `5174` (admin), and `8080` (API).

## Deployment Notes (Render / Cloud)

- **Backend:** Deploy `backend/` as a Docker web service. Set `DB_URL` (managed MySQL with SSL), `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=None`, `SEED_DEMO_DATA=false`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CUSTOMER_APP_URL`, `ADMIN_APP_URL`, `RAZORPAY_*`, and `MAIL_*`.
- **Frontends:** Deploy `customer-frontend/` and `admin-frontend/` as static sites with `VITE_API_BASE_URL=https://<backend-host>/api` and SPA fallback rewrites (`/* -> /index.html`).
- **Razorpay Webhook:** Point `https://<backend-host>/api/payments/webhook` in the Razorpay dashboard and match `RAZORPAY_WEBHOOK_SECRET`.
