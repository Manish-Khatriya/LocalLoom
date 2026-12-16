# LocalService

**Live Demo:** https://localservice-customer.onrender.com

A full-stack local home service booking app built with Spring Boot, React, and MySQL. It has a customer website and a separate admin panel connected to one REST API.

## Features

### Customer Side
- Browse and search 12 service categories and 24 home services with filters and sorting
- Service details with date/time slot picker, reviews, and GST price breakdown
- Multi-step booking with saved addresses and coupon codes
- Payment via Razorpay (UPI, Cards, Net Banking, Wallets) and Pay After Service (COD)
- Live booking status tracking, rescheduling, cancellation, and downloadable PDF invoices
- Mobile-responsive UI

### Admin Panel
- Analytics dashboard with revenue charts (3d, 7d, 30d, 6m, 1y) and category stats
- Manage bookings, assign available providers, and update job statuses
- Manage customers, providers, services, categories, coupons, reviews, and settings
- View payments, process refunds, download invoices, and check audit logs

### Backend & Security
- JWT auth with `HttpOnly` cookies (separate sessions for Customer and Admin) and refresh token rotation
- Role-based access (`CUSTOMER`, `ADMIN`, `PROVIDER`), CSRF protection, and login throttling
- Server-side Razorpay signature verification and OpenPDF invoice generation
- Flyway migrations (`V1`–`V3`), Swagger docs, and SMTP email notifications

## Tech Stack

- **Backend:** Java 17, Spring Boot 3, Spring Security, JPA, MySQL 8, Flyway, Razorpay SDK, OpenPDF
- **Frontend:** React 18, Vite, React Router, Axios, Recharts, Lucide Icons
- **Tools:** Maven, Docker, JUnit 5

## Project Structure

```text
LocalLoom/
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/localservice/
│       │   ├── admin/
│       │   ├── audit/
│       │   ├── booking/
│       │   ├── catalog/
│       │   ├── common/
│       │   ├── config/
│       │   ├── exception/
│       │   ├── invoice/
│       │   ├── notification/
│       │   ├── payment/
│       │   ├── provider/
│       │   ├── security/
│       │   └── user/
│       ├── main/resources/
│       │   ├── application.yml
│       │   ├── db/migration/
│       │   └── templates/email/
│       └── test/
├── customer-frontend/       # Customer React app (port 5173)
├── admin-frontend/          # Admin React app (port 5174)
├── docker-compose.yml
├── .env.example
└── .gitignore
```

## Run Locally

1. Copy `.env.example` to `.env` (same for `customer-frontend` and `admin-frontend`) and add your MySQL, JWT, and Razorpay credentials.
2. Start backend:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
3. Start customer app:
   ```bash
   cd customer-frontend
   npm install
   npm run dev
   ```
4. Start admin panel:
   ```bash
   cd admin-frontend
   npm install
   npm run dev
   ```

**Or with Docker:**
```bash
docker compose up --build
```

## Tests

```bash
cd backend && mvn test
```
