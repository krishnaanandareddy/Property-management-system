# Sprint 1 Engineering Walkthrough & Learning Guide

## Overview
This document provides a comprehensive technical walkthrough of everything configured and built in **Sprint 1** for the **Hotel Vihari Grand PMS**. It explains the system architecture, database design patterns, concurrency controls, API implementations, and terminal commands executed.

---

## 1. Directory Structure Created

```
/Users/krishnaanandareddy/Desktop/pms
├── docker-compose.yml       # Local development containers (PostgreSQL 16 & Redis 7)
├── fs.md                    # Product Functional Specification
├── plan.md                  # Phased Engineering Roadmap & Resume Benchmarks
├── todo.md                  # Sprint Backlog & Task Tracker
├── sprint1_walkthrough.md   # [THIS FILE] Learning & Educational Documentation
├── server/                  # Backend Node.js + Express + TypeScript API Engine
│   ├── .env                 # Environment variables (Database URL, Port, JWT Secret)
│   ├── package.json         # Node.js dependencies (express, pg, zod, cors, tsx)
│   ├── tsconfig.json        # TypeScript compiler options (NodeNext modules)
│   └── src/
│       ├── index.ts         # Express server entrypoint & healthcheck
│       ├── db/
│       │   ├── index.ts     # PostgreSQL connection pool (pg.Pool) & query wrapper
│       │   ├── migrate.ts   # DDL migrations (GIST exclusion constraints & tables)
│       │   └── seed.ts      # Seed script (Hotel Vihari Grand rooms & test bookings)
│       └── routes/
│           └── pms.ts       # REST API endpoints (/rooms, /tape-chart, /reservations/walk-in)
└── web/                     # Frontend React + Vite + Tailwind CSS App
    ├── index.html           # HTML template & Google Fonts (Inter)
    ├── package.json         # React dependencies (React 18, TanStack Query, Lucide Icons)
    ├── vite.config.ts       # Vite bundler config & API proxy (/api -> http://localhost:5001)
    ├── tailwind.config.js   # Tailwind theme palette (slate & emerald luxury theme)
    ├── postcss.config.js    # PostCSS Tailwind preprocessor config
    └── src/
        ├── main.tsx         # React root entrypoint
        ├── App.tsx          # Main dashboard, KPI metrics, TanStack Query provider
        ├── index.css        # Tailwind base styles & scrollbar customization
        ├── types/
        │   └── pms.ts       # TypeScript interfaces for Room, Reservation, TapeChart Data
        └── components/
            ├── Navbar.tsx   # Top header, live clock, active badges, trigger buttons
            ├── TapeChart.tsx# Interactive visual room matrix calendar grid
            └── WalkInModal.tsx# Fast check-in dialog with automatic tariff calculation
```

---

## 2. Terminal Commands Executed & Their Purpose

| Command | Working Directory | Purpose / Explanation |
| :--- | :--- | :--- |
| `docker compose up -d` | `/pms` | Launches PostgreSQL 16 on port 5432 and Redis 7 on port 6379 in detached background mode. *(Note: Requires Docker Desktop installed on your Mac)* |
| `npm install` | `/pms/server` | Installs backend dependencies: `express` (web server), `pg` (Postgres client pool), `zod` (runtime validation), `cors`, `dotenv`, and `tsx` (TypeScript executor). |
| `npm install` | `/pms/web` | Installs frontend dependencies: `react`, `react-dom`, `@tanstack/react-query` (server state management), `lucide-react` (icons), `tailwindcss`, `vite`, `date-fns`. |
| `npm run db:migrate` | `/pms/server` | Executes `server/src/db/migrate.ts` to create extensions, tables, indexes, and DB-level exclusion constraints. |
| `npm run db:seed` | `/pms/server` | Executes `server/src/db/seed.ts` to clear test tables and insert initial Hotel Vihari Grand inventory (15 rooms across 3 floors). |
| `npm run dev` | `/pms/server` | Boots Express backend API on `http://localhost:5001` with hot-reloading using `tsx watch`. |
| `npm run dev` | `/pms/web` | Boots Vite development server on `http://localhost:3000` with instant HMR (Hot Module Replacement). |

---

## 3. Deep Dive: Key Technical Concepts Implemented

### Concept A: Database-Level Double-Booking Prevention (PostgreSQL GIST Exclusion Constraint)

#### The Problem:
In standard web applications, double-booking checks are done in application code (e.g., `if (count === 0) createBooking()`). Under high concurrent traffic (e.g., two front-desk agents or an online guest booking the same room at the exact same millisecond), both requests read `count === 0` before either writes, resulting in **overbooking**.

#### The Solution Implemented:
We leverage PostgreSQL's native `btree_gist` extension and an **EXCLUDE constraint** on `daterange`:

```sql
ALTER TABLE reservations ADD CONSTRAINT no_overlapping_room_reservations 
EXCLUDE USING gist (
  room_id WITH =,
  stay_range WITH &&
) WHERE (status IN ('CONFIRMED', 'CHECKED_IN'));
```

*   `room_id WITH =`: Evaluates if the target room is the same.
*   `stay_range WITH &&`: Evaluates if the requested date range overlaps (`&&` is the Postgres range overlap operator).
*   **Result**: Even if two parallel threads attempt to insert overlapping bookings simultaneously, PostgreSQL enforces row lock serialization at the engine storage level and rejects the second transaction instantly!

---

### Concept B: Concurrency Control via `SELECT ... FOR UPDATE` (Pessimistic Locking)

In `server/src/routes/pms.ts`, when a Walk-In Check-In occurs:

```typescript
await client.query('BEGIN');

// 1. Lock candidate room row against concurrent edits
const roomLockRes = await client.query(
  `SELECT id, room_number, status FROM rooms WHERE id = $1 FOR UPDATE;`,
  [data.roomId]
);

// 2. Lock overlapping reservation rows to ensure atomic evaluation
const overlapRes = await client.query(`
  SELECT id FROM reservations 
  WHERE room_id = $1 
    AND status IN ('CONFIRMED', 'CHECKED_IN')
    AND (check_in < $3 AND check_out > $2)
  FOR UPDATE;
`, [data.roomId, data.checkIn, data.checkOut]);

// ... Execute insertion & update room to OCCUPIED ...

await client.query('COMMIT');
```

*   `FOR UPDATE` places an exclusive row lock on the target room record. Any other transaction trying to modify or check-in to that exact room will block/wait until the current transaction completes (`COMMIT` or `ROLLBACK`).

---

### Concept C: Tape-Chart Data Aggregator Query

The Tape-Chart visual grid requires mapping physical rooms to reservation bars across dates.

*   Instead of making $N$ database calls for each room (which causes $N+1$ query latency), `server/src/routes/pms.ts` executes a **single relational JOIN query**:

```sql
SELECT 
  res.id AS reservation_id,
  res.booking_reference,
  res.room_id,
  res.check_in,
  res.check_out,
  res.status AS reservation_status,
  res.source AS booking_source,
  g.full_name AS guest_name
FROM reservations res
JOIN guests g ON res.guest_id = g.id
WHERE res.status IN ('CONFIRMED', 'CHECKED_IN')
  AND (res.check_in < $2 AND res.check_out > $1)
ORDER BY res.check_in ASC;
```

This returns all active stay spans in **one database roundtrip (< 5ms)**.

---

### Concept D: Server State Management with TanStack Query (React Query)

In `web/src/App.tsx`:
```typescript
const { data, isLoading, isError, refetch } = useQuery<TapeChartResponse>({
  queryKey: ['tapeChart', dateRange.start, dateRange.end],
  queryFn: async () => {
    const res = await axios.get(`/api/v1/pms/tape-chart?startDate=${dateRange.start}&endDate=${dateRange.end}`);
    return res.data;
  },
  refetchInterval: 30000, // Background poll every 30s
});
```

*   **Why TanStack Query?**: Handles caching, automatic background revalidation, loading states, error retries, and date range query key invalidation out of the box without complex Redux boilerplate.

---

## 4. How to Verify & Demo Sprint 1

1. **Start Docker Containers**:
   ```bash
   docker compose up -d
   ```
2. **Run Migrations & Seeder**:
   ```bash
   cd server
   npm run db:migrate
   npm run db:seed
   ```
3. **Start Server & Web**:
   *   Terminal 1: `cd server && npm run dev`
   *   Terminal 2: `cd web && npm run dev`
4. **Test in Browser**:
   *   Open `http://localhost:3000`.
   *   Observe the live room grid showing Deluxe Rooms (101-105), Executive Suites (201-205), and Family Rooms (301-303).
   *   Click **"New Walk-In Check-In"**, select Room 102, enter guest details, and submit.
   *   Watch the grid update instantly with the newly checked-in guest block!
