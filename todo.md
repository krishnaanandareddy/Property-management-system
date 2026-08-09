# Hotel Vihari Grand PMS - Project Task Tracker & Sprint Backlog

## Overall Progress Overview
- [x] **Phase 0: Planning & Specification** (Functional Spec `fs.md` & Phased Plan `plan.md` created)
- [x] **Sprint 1: Core Foundation, DB Schema & Interactive Tape-Chart Grid** ◄ *[COMPLETED]*
- [ ] **Sprint 2: Walk-In Check-In, Folio Billing & GST Invoicing** ◄ *[NEXT SPRINT]*
- [ ] **Sprint 3: WhatsApp Workflows, Razorpay & iCal OTA Sync**
- [ ] **Sprint 4: Deployment, Performance Optimization & Resume Polish**

---

## 🏃 Sprint 1: Core Foundation, Database Schema & Tape-Chart Grid
> **Target Outcome**: A functional, live visual Tape-Chart Grid connected to a PostgreSQL database with concurrency lock enforcement.

### 1. Project Initialization & Tooling
- [x] **Task 1.1**: Initialize project folder structure (`/server` Node.js TypeScript API, `/web` React + Vite + Tailwind frontend).
- [x] **Task 1.2**: Create `docker-compose.yml` for PostgreSQL 16 & Redis 7 local development instances.
- [x] **Task 1.3**: Configure TypeScript, ESLint, and environment configurations (`.env`).

### 2. Database Schema & Migration Setup
- [x] **Task 2.1**: Write and execute PostgreSQL DDL migration scripts (`server/src/db/migrate.ts`):
  - Enabled extensions: `uuid-ossp`, `btree_gist`.
  - Tables: `room_types`, `rooms`, `guests`, `reservations`, `folios`, `folio_items`, `payments`.
  - Constraints: Added GIST exclusion constraint (`no_overlapping_room_reservations`) to prevent double-bookings.
- [x] **Task 2.2**: Write database seed script (`server/src/db/seed.ts`) populated with Hotel Vihari Grand inventory (Deluxe AC, Executive Suites, Family Rooms 101-303).

### 3. Backend API Engine (Node.js / Express / TypeScript)
- [x] **Task 3.1**: Setup database connection pooling (`server/src/db/index.ts`).
- [x] **Task 3.2**: Implement `GET /api/v1/pms/rooms` endpoint (list all rooms & cleaning statuses).
- [x] **Task 3.3**: Implement `GET /api/v1/pms/tape-chart` endpoint (aggregates rooms + active reservation date spans for grid rendering).
- [x] **Task 3.4**: Implement `POST /api/v1/pms/reservations/walk-in` endpoint with transactional row lock (`SELECT FOR UPDATE`).

### 4. Frontend React Tape-Chart UI & Design System
- [x] **Task 4.1**: Set up Tailwind CSS design system, colors, custom fonts, and UI tokens.
- [x] **Task 4.2**: Build Navigation Header with Live Clock, Status Badges, and Date Range Selector.
- [x] **Task 4.3**: Build **Interactive Tape-Chart Grid Component** (`web/src/components/TapeChart.tsx`):
  - Left Y-Axis: Room numbers, floors, category badges, and clean/dirty status indicators.
  - Top X-Axis: Calendar days date headers.
  - Grid Body: Interactive reservation blocks with source badges (Walk-in, MMT, Direct) and status color coding (`CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`).
- [x] **Task 4.4**: Build Fast Walk-In Check-In Modal Dialog (`web/src/components/WalkInModal.tsx`).
- [x] **Task 4.5**: Connect React components to Backend API using TanStack Query.

---

## 📅 Sprint 2 Backlog (Upcoming)
- [ ] Quick Guest Check-In Modal & Aadhaar ID capture
- [ ] Itemized Folio Billing & Room Service charge addition
- [ ] Automated Indian GST calculation engine (CGST, SGST, IGST)
- [ ] Downloadable PDF Invoice generator
- [ ] Public Direct Booking Engine landing page

---

## 📅 Sprint 3 Backlog (Upcoming)
- [ ] Meta WhatsApp Business API integration (Instant PDF Vouchers & Web Pre-Checkin)
- [ ] Razorpay / UPI Instant Payment Gateway
- [ ] 2-Way iCal Sync for MakeMyTrip / Agoda / Airbnb
- [ ] Real-time Socket.io multi-terminal grid synchronization

---

## 📅 Sprint 4 Backlog (Upcoming)
- [ ] Production Docker Deployment & Nginx Reverse Proxy
- [ ] PgBouncer PostgreSQL connection pool tuning
- [ ] OpenTelemetry & Redis rate limiting
- [ ] Resume Documentation & Architecture Writeup
