import { pool } from './index.js';

async function migrate() {
  console.log('🚀 Running PostgreSQL Database Migrations for Hotel Vihari Grand PMS...');

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Enable Required Extensions
    await client.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    await client.query(`CREATE EXTENSION IF NOT EXISTS "btree_gist";`);

    // 2. Room Categories Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS room_types (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(100) NOT NULL,
        code VARCHAR(20) UNIQUE NOT NULL,
        base_price NUMERIC(10, 2) NOT NULL,
        max_occupancy INT NOT NULL DEFAULT 2,
        description TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 3. Rooms Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS rooms (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE RESTRICT,
        room_number VARCHAR(20) UNIQUE NOT NULL,
        floor_number INT NOT NULL DEFAULT 1,
        status VARCHAR(20) NOT NULL DEFAULT 'CLEAN' CHECK (status IN ('CLEAN', 'DIRTY', 'INSPECTION', 'MAINTENANCE', 'OCCUPIED')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. Guests Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS guests (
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
    `);

    // 5. Reservations Table with Date Range Exclusion Constraint
    await client.query(`
      CREATE TABLE IF NOT EXISTS reservations (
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
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT check_dates CHECK (check_out > check_in)
      );
    `);

    // Add exclusion constraint if not exists to avoid duplicate constraint errors
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'no_overlapping_room_reservations'
        ) THEN
          ALTER TABLE reservations ADD CONSTRAINT no_overlapping_room_reservations 
          EXCLUDE USING gist (
            room_id WITH =,
            stay_range WITH &&
          ) WHERE (status IN ('CONFIRMED', 'CHECKED_IN'));
        END IF;
      END $$;
    `);

    // Indexes for high performance
    await client.query(`CREATE INDEX IF NOT EXISTS idx_reservations_stay_range ON reservations USING gist (stay_range);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_reservations_room_type ON reservations (room_type_id, status);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_rooms_floor ON rooms (floor_number, room_number);`);

    // 6. Folios Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS folios (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
        invoice_number VARCHAR(50) UNIQUE NOT NULL,
        total_taxable_amount NUMERIC(10, 2) DEFAULT 0,
        cgst_amount NUMERIC(10, 2) DEFAULT 0,
        sgst_amount NUMERIC(10, 2) DEFAULT 0,
        igst_amount NUMERIC(10, 2) DEFAULT 0,
        total_amount NUMERIC(10, 2) DEFAULT 0,
        amount_paid NUMERIC(10, 2) DEFAULT 0,
        balance_due NUMERIC(10, 2) DEFAULT 0,
        status VARCHAR(20) DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED', 'VOID')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 7. Folio Items Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS folio_items (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        folio_id UUID NOT NULL REFERENCES folios(id) ON DELETE CASCADE,
        item_type VARCHAR(40) NOT NULL CHECK (item_type IN ('ROOM_CHARGE', 'EXTRA_BED', 'FOOD_BEVERAGE', 'LAUNDRY', 'EARLY_CHECKIN', 'LATE_CHECKOUT', 'MISC')),
        description VARCHAR(255) NOT NULL,
        unit_price NUMERIC(10, 2) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 12.00,
        taxable_value NUMERIC(10, 2) NOT NULL,
        cgst NUMERIC(10, 2) NOT NULL DEFAULT 0,
        sgst NUMERIC(10, 2) NOT NULL DEFAULT 0,
        igst NUMERIC(10, 2) NOT NULL DEFAULT 0,
        total NUMERIC(10, 2) NOT NULL,
        posted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 8. Payments Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        folio_id UUID NOT NULL REFERENCES folios(id) ON DELETE CASCADE,
        amount NUMERIC(10, 2) NOT NULL,
        payment_mode VARCHAR(30) NOT NULL CHECK (payment_mode IN ('CASH', 'UPI_QR', 'CREDIT_CARD', 'DEBIT_CARD', 'OTA_PREPAID', 'CORPORATE_BTC')),
        transaction_reference VARCHAR(100),
        payment_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query('COMMIT');
    console.log('✅ PostgreSQL Database Migrations Completed Successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
