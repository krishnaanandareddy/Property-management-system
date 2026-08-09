# Hotel Vihari Grand PMS: Phased Implementation & High-Performance Systems Architecture

## Executive Summary & Engineering Vision
This document outlines the end-to-end technical implementation plan for **Hotel Vihari Grand Property Management System (PMS)**. 

Beyond providing a full-fledged, zero-downtime operational platform for **Hotel Vihari Grand**, this project is architected with **Tier-1 Systems & Full-Stack Engineering Principles** (benchmarked against engineering expectations at **Google, Uber, Rubrik, Cohesity, and Amazon**).

Key engineering highlights engineered into this platform:
*   **Zero-Collision Concurrency Engine**: Guaranteed double-booking elimination using PostgreSQL `EXCLUDE` GIST constraints and `SELECT ... FOR UPDATE` row locks under high concurrent load.
*   **Transactional Outbox Pattern**: Guaranteed at-least-once event delivery for WhatsApp PDF notifications and OTA channel syncs, resilient against process crashes.
*   **Real-Time State Synchronization**: Redis Pub/Sub + WebSockets for sub-50ms tape-chart grid updates across distributed front-desk staff terminals.
*   **High-Performance Cash & GST Folio Engine**: Double-entry ledger accounting model ensuring immutable financial audit logs and automated Indian GST compliance.

---

## Technical Stack Standard

| Layer | Technology Selected | Rationale / Production Benchmark |
| :--- | :--- | :--- |
| **Frontend Framework** | React 18 + Vite + TypeScript | Type safety, component modularity, virtualized grid rendering |
| **State & Data Fetching** | TanStack Query v5 + Zustand | Optimistic UI updates, server-state caching, minimal re-renders |
| **Styling & UI Components** | Tailwind CSS + Lucide Icons + Shadcn UI | Premium, clean, dark-mode ready design system |
| **Backend API Gateway** | Node.js + Express / Fastify (TypeScript) | Non-blocking event loop, high throughput async I/O |
| **Database Engine** | PostgreSQL 16+ (btree & GIST indexes) | ACID compliance, row-level locks, exclusion constraints, jsonb flexibility |
| **Queue & Cache Layer** | Redis + BullMQ | Distributed locks, message queue with dead-letter queue (DLQ) & retry logic |
| **Real-Time Messaging** | Socket.io + Redis Adapter | Horizontally scalable WebSocket pub/sub across API instances |
| **Third-Party APIs** | Meta WhatsApp Business API, Razorpay/UPI, iCal | External integrations for payments, vouchers, and OTAs |
| **DevOps & Monitoring** | Docker, Nginx, PgBouncer, GitHub Actions | Production containerization, connection pooling, automated CI/CD |

---

## Roadmap & Systems Architecture Plan

```mermaid
graph TD
    P1[Phase 1: Architecture & Monorepo Infrastructure] --> P2[Phase 2: Data Model, Constraints & Advanced SQL Engine]
    P2 --> P3[Phase 3: Core API Services & Concurrency Control]
    P3 --> P4[Phase 4: Transactional Outbox & Background Job Workers]
    P4 --> P5[Phase 5: React Virtualized Tape Chart & Front Desk UI]
    P5 --> P6[Phase 6: Channel Manager & WhatsApp Integration]
    P6 --> P7[Phase 7: Observability, Security & Production Deployment]
```

---

## Phase 1: Architecture Setup & Infrastructure Foundation
*   **Monorepo Workspace Setup**:
    *   `/apps/web`: React SPA frontend with Vite.
    *   `/apps/server`: Node.js REST API & WebSocket server.
    *   `/packages/shared`: Shared TypeScript types, Zod schemas, GST tax calculators.
*   **Docker Container Environment**: Docker Compose orchestrating PostgreSQL 16, Redis 7, and PgBouncer connection pooler for local development and testing.

---

## Phase 2: Database Design, Advanced ERD & Concurrency-Safe Schema

```mermaid
erDiagram
    ROOM_TYPES ||--o{ ROOMS : categorization
    ROOMS ||--o{ RESERVATIONS : assigned_to
    GUESTS ||--o{ RESERVATIONS : booked_by
    RESERVATIONS ||--|{ FOLIOS : generates
    FOLIOS ||--o{ FOLIO_ITEMS : contains
    FOLIOS ||--o{ PAYMENTS : settled_by
    RESERVATIONS ||--o{ OUTBOX_EVENTS : triggers
    ROOMS ||--o{ HOUSEKEEPING_LOGS : tracks

    ROOM_TYPES {
        uuid id PK
        string name
        string code
        decimal base_price
        int max_occupancy
    }

    ROOMS {
        uuid id PK
        uuid room_type_id FK
        string room_number
        int floor_number
        string status "CLEAN|DIRTY|INSPECTION|MAINTENANCE|OCCUPIED"
    }

    GUESTS {
        uuid id PK
        string full_name
        string phone
        string email
        string id_type "AADHAAR|PASSPORT|DRIVING_LICENSE|VOTER_ID"
        string id_number
        string state
    }

    RESERVATIONS {
        uuid id PK
        string booking_reference UNIQUE
        uuid guest_id FK
        uuid room_id FK
        uuid room_type_id FK
        daterange stay_range
        string status "CONFIRMED|CHECKED_IN|CHECKED_OUT|CANCELLED|NO_SHOW"
        string source "DIRECT_WEB|WALK_IN|GOOGLE_HOTELS|MAKE_MY_TRIP|AGODA|BOOKING_COM"
        decimal room_rate_per_night
        decimal total_amount
    }

    OUTBOX_EVENTS {
        uuid id PK
        string event_type "BOOKING_CREATED|CHECKIN_DONE|CHECKOUT_DONE"
        jsonb payload
        string status "PENDING|PROCESSED|FAILED"
        int retry_count
        timestamp created_at
    }
```

### PostgreSQL DDL Schema (With PostGIS / GIST Exclusion Constraints)

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- Room Categories
CREATE TABLE room_types (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    base_price NUMERIC(10, 2) NOT NULL,
    max_occupancy INT NOT NULL DEFAULT 2,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Rooms Table
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
    room_number VARCHAR(20) UNIQUE NOT NULL,
    floor_number INT NOT NULL DEFAULT 1,
    status VARCHAR(20) NOT NULL DEFAULT 'CLEAN' CHECK (status IN ('CLEAN', 'DIRTY', 'INSPECTION', 'MAINTENANCE', 'OCCUPIED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Guests Table
CREATE TABLE guests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100),
    id_type VARCHAR(30) CHECK (id_type IN ('AADHAAR', 'PASSPORT', 'DRIVING_LICENSE', 'VOTER_ID')),
    id_number VARCHAR(50),
    address TEXT,
    city VARCHAR(50),
    state VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Reservations Table with Database-Enforced Exclusion Constraint against Double Booking
CREATE TABLE reservations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_reference VARCHAR(30) UNIQUE NOT NULL,
    guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE RESTRICT,
    room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
    check_in DATE NOT NULL,
    check_out DATE NOT NULL,
    stay_range DATERANGE GENERATED ALWAYS AS (daterange(check_in, check_out, '[)')) STORED,
    status VARCHAR(30) NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW')),
    source VARCHAR(30) NOT NULL DEFAULT 'WALK_IN' CHECK (source IN ('DIRECT_WEB', 'WALK_IN', 'GOOGLE_HOTELS', 'MAKE_MY_TRIP', 'AGODA', 'BOOKING_COM')),
    room_rate_per_night NUMERIC(10, 2) NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_dates CHECK (check_out > check_in),
    -- EXCLUSION CONSTRAINT: Prevents overlapping reservations for the same physical room in Postgres engine
    CONSTRAINT no_overlapping_room_reservations EXCLUDE USING gist (
        room_id WITH =,
        stay_range WITH &&
    ) WHERE (status IN ('CONFIRMED', 'CHECKED_IN'))
);

-- Indexing for Query Optimization
CREATE INDEX idx_reservations_stay_range ON reservations USING gist (stay_range);
CREATE INDEX idx_reservations_room_type ON reservations (room_type_id, status);

-- Transactional Outbox Pattern Table
CREATE TABLE outbox_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    aggregate_type VARCHAR(50) NOT NULL,
    aggregate_id UUID NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSED', 'FAILED')),
    retry_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## Phase 3: High-Frequency & Concurrency SQL Queries

### 1. Atomic Double-Booking Prevention Query
```sql
-- Atomic Check-in & Room Lock using SELECT ... FOR UPDATE
BEGIN;

-- Lock candidate room
SELECT id, room_number, status 
FROM rooms 
WHERE id = $1 AND status = 'CLEAN' 
FOR UPDATE;

-- Verify no overlapping active reservation exists for target stay dates
SELECT id FROM reservations 
WHERE room_id = $1 
  AND status IN ('CONFIRMED', 'CHECKED_IN')
  AND stay_range && daterange($2, $3, '[)')
FOR UPDATE;

-- Perform Reservation Assignment & Status Update
UPDATE reservations 
SET room_id = $1, status = 'CHECKED_IN' 
WHERE id = $4 AND status = 'CONFIRMED';

UPDATE rooms SET status = 'OCCUPIED' WHERE id = $1;

-- Insert Transactional Outbox Event for WhatsApp Notification Engine
INSERT INTO outbox_events (aggregate_type, aggregate_id, event_type, payload)
VALUES ('RESERVATION', $4, 'CHECKIN_COMPLETED', json_build_object('reservation_id', $4, 'room_id', $1));

COMMIT;
```

### 2. Daily RevPAR, ADR & Occupancy Aggregate Query
```sql
WITH inventory AS (
    SELECT COUNT(*) AS total_rooms FROM rooms WHERE status != 'MAINTENANCE'
),
daily_occupancy AS (
    SELECT 
        COUNT(DISTINCT room_id) AS occupied_rooms,
        COALESCE(SUM(room_rate_per_night), 0) AS total_revenue
    FROM reservations
    WHERE status = 'CHECKED_IN' 
      AND stay_range @> $1::date
)
SELECT 
    d.occupied_rooms,
    i.total_rooms,
    ROUND((d.occupied_rooms::decimal / i.total_rooms::decimal) * 100, 2) AS occupancy_rate_pct,
    d.total_revenue,
    CASE WHEN d.occupied_rooms > 0 THEN ROUND(d.total_revenue / d.occupied_rooms, 2) ELSE 0 END AS adr,
    ROUND(d.total_revenue / i.total_rooms, 2) AS revpar
FROM daily_occupancy d, inventory i;
```

---

## Phase 4: Low-Level Design & Background Job Processing

### 4.1 Transactional Outbox Pattern Architecture
```
[HTTP Request: Create Booking]
         │
         ▼
[Postgres DB Transaction] ────► Writes Reservation Record
                          ────► Writes Outbox_Event Record
         │ (Commit)
         ▼
[BullMQ Outbox Worker (Polling/CDC)]
         │
         ├───────────────────────► [WhatsApp Worker] ──► Meta API (PDF Voucher)
         ├───────────────────────► [Channel Manager] ──► Push OTA Availability
         └───────────────────────► [WebSocket Server] ──► Push Tape Chart Update
```

---

## Phase 5: Frontend Architecture (React + Tape Chart)
*   **Virtualised Tape Chart**: Render 50+ rooms $\times$ 30 days matrix without lag using windowing algorithms.
*   **Optimistic UI Updates**: React Query mutations updating reservation positions immediately, rolling back cleanly if API fails.
*   **Guest ID Upload & KYC**: HTML5 camera input for rapid Aadhaar card photo capture at front desk.

---

## Phase 6: Channel Manager & WhatsApp Integration
*   **iCal Feed Exporter**: Dynamic endpoint exposing `.ics` files per room category.
*   **WhatsApp API Worker**: Sending interactive WhatsApp messages with PDF invoices attached.

---

## Phase 7: Deployment, Security & Production Setup
*   **Container Security**: Multi-stage Docker build producing lightweight Alpine Node.js runtime images.
*   **Connection Pooling**: PgBouncer configuration managing 100+ concurrent front-desk & web connections efficiently.
*   **PII Encryption**: AES-256-GCM symmetric encryption for storing guest Aadhaar / Passport IDs at rest.

---

## Resume Impact Summary (For Google, Uber, Rubrik, Cohesity Interviews)

| Core Feature Built | Technical Resume Bullet Point |
| :--- | :--- |
| **Concurrency & Locking** | *"Engineered a zero-collision reservation engine using PostgreSQL GIST exclusion constraints and `SELECT FOR UPDATE` row locks, preventing race conditions under high concurrent booking traffic."* |
| **Event Reliability** | *"Implemented the Transactional Outbox Pattern with BullMQ and Redis to guarantee at-least-once delivery for asynchronous WhatsApp guest messaging and OTA channel syncs."* |
| **Real-Time State Sync** | *"Designed a sub-50ms multi-terminal synchronization pipeline using Redis Pub/Sub and WebSockets to sync front-desk tape-chart state across simultaneous staff sessions."* |
| **Financial System** | *"Built a double-entry ledger folio engine handling itemized room & F&B billing with automated Indian GST calculation and PDF voucher generation."* |
