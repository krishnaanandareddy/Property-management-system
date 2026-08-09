import { pool } from './index.js';

async function seed() {
  console.log('🌱 Seeding initial inventory data for Hotel Vihari Grand...');

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Clear existing data in dev
    await client.query(`TRUNCATE room_types, rooms, guests, reservations, folios, folio_items, payments RESTART IDENTITY CASCADE;`);

    // 1. Insert Room Categories
    const roomTypeRes = await client.query(`
      INSERT INTO room_types (name, code, base_price, max_occupancy, description)
      VALUES 
        ('Deluxe AC Room', 'DELUXE_AC', 2200.00, 2, 'Spacious AC room with King size bed, Wi-Fi, and hot water.'),
        ('Executive Suite', 'EXEC_SUITE', 3500.00, 3, 'Premium suite with balcony, living area, mini fridge, and AC.'),
        ('Family Room (4 Bed)', 'FAMILY_ROOM', 4200.00, 4, 'Large room with 2 Queen beds, ideal for pilgrim families & groups.')
      RETURNING id, code;
    `);

    const typeMap: Record<string, string> = {};
    roomTypeRes.rows.forEach(row => {
      typeMap[row.code] = row.id;
    });

    // 2. Insert Rooms for Hotel Vihari Grand (3 Floors, 15 Rooms total)
    const roomData = [
      // Floor 1 - Deluxe AC Rooms
      { number: '101', floor: 1, typeId: typeMap['DELUXE_AC'], status: 'CLEAN' },
      { number: '102', floor: 1, typeId: typeMap['DELUXE_AC'], status: 'CLEAN' },
      { number: '103', floor: 1, typeId: typeMap['DELUXE_AC'], status: 'DIRTY' },
      { number: '104', floor: 1, typeId: typeMap['DELUXE_AC'], status: 'CLEAN' },
      { number: '105', floor: 1, typeId: typeMap['DELUXE_AC'], status: 'INSPECTION' },

      // Floor 2 - Executive Suites
      { number: '201', floor: 2, typeId: typeMap['EXEC_SUITE'], status: 'CLEAN' },
      { number: '202', floor: 2, typeId: typeMap['EXEC_SUITE'], status: 'CLEAN' },
      { number: '203', floor: 2, typeId: typeMap['EXEC_SUITE'], status: 'MAINTENANCE' },
      { number: '204', floor: 2, typeId: typeMap['EXEC_SUITE'], status: 'CLEAN' },
      { number: '205', floor: 2, typeId: typeMap['EXEC_SUITE'], status: 'CLEAN' },

      // Floor 3 - Family Rooms
      { number: '301', floor: 3, typeId: typeMap['FAMILY_ROOM'], status: 'CLEAN' },
      { number: '302', floor: 3, typeId: typeMap['FAMILY_ROOM'], status: 'DIRTY' },
      { number: '303', floor: 3, typeId: typeMap['FAMILY_ROOM'], status: 'CLEAN' },
    ];

    const roomMap: Record<string, string> = {};
    for (const r of roomData) {
      const res = await client.query(
        `INSERT INTO rooms (room_type_id, room_number, floor_number, status) VALUES ($1, $2, $3, $4) RETURNING id, room_number;`,
        [r.typeId, r.number, r.floor, r.status]
      );
      roomMap[r.number] = res.rows[0].id;
    }

    // 3. Insert Test Guests
    const guest1 = await client.query(`
      INSERT INTO guests (full_name, phone, email, id_type, id_number, city, state)
      VALUES ('Rajesh Kumar', '+91 9876543210', 'rajesh.kumar@example.com', 'AADHAAR', '3412-8901-5612', 'Hyderabad', 'Telangana')
      RETURNING id;
    `);

    const guest2 = await client.query(`
      INSERT INTO guests (full_name, phone, email, id_type, id_number, city, state)
      VALUES ('Sunita Verma', '+91 9123456789', 'sunita.v@example.com', 'DRIVING_LICENSE', 'AP-09-2021-9988', 'Vijayawada', 'Andhra Pradesh')
      RETURNING id;
    `);

    const guest3 = await client.query(`
      INSERT INTO guests (full_name, phone, email, id_type, id_number, city, state)
      VALUES ('Venkatesh Rao', '+91 9988776655', 'venkat.rao@example.com', 'AADHAAR', '7890-1234-5678', 'Bengaluru', 'Karnataka')
      RETURNING id;
    `);

    // 4. Insert Seed Reservations (Overlapping today for tape-chart demo)
    const today = new Date();
    const formatDate = (d: Date) => d.toISOString().split('T')[0];

    const todayStr = formatDate(today);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = formatDate(tomorrow);

    const in3Days = new Date(today);
    in3Days.setDate(in3Days.getDate() + 3);
    const in3DaysStr = formatDate(in3Days);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = formatDate(yesterday);

    const in5Days = new Date(today);
    in5Days.setDate(in5Days.getDate() + 5);
    const in5DaysStr = formatDate(in5Days);

    // Reservation 1: Active Checked-In Guest in Room 101
    await client.query(`
      INSERT INTO reservations (booking_reference, guest_id, room_id, room_type_id, check_in, check_out, status, source, room_rate_per_night, total_amount, notes)
      VALUES ('HVG-2026-001', $1, $2, $3, $4, $5, 'CHECKED_IN', 'WALK_IN', 2200.00, 4400.00, 'Requested high floor, paid cash advance ₹2,000.')
    `, [guest1.rows[0].id, roomMap['101'], typeMap['DELUXE_AC'], yesterdayStr, in3DaysStr]);

    // Update room 101 status to OCCUPIED
    await client.query(`UPDATE rooms SET status = 'OCCUPIED' WHERE id = $1`, [roomMap['101']]);

    // Reservation 2: Confirmed Upcoming Booking for Room 201
    await client.query(`
      INSERT INTO reservations (booking_reference, guest_id, room_id, room_type_id, check_in, check_out, status, source, room_rate_per_night, total_amount, notes)
      VALUES ('HVG-2026-002', $1, $2, $3, $4, $5, 'CONFIRMED', 'MAKE_MY_TRIP', 3500.00, 7000.00, 'Prepaid via MMT.')
    `, [guest2.rows[0].id, roomMap['201'], typeMap['EXEC_SUITE'], todayStr, tomorrowStr]);

    // Reservation 3: Confirmed Booking for Room 301
    await client.query(`
      INSERT INTO reservations (booking_reference, guest_id, room_id, room_type_id, check_in, check_out, status, source, room_rate_per_night, total_amount, notes)
      VALUES ('HVG-2026-003', $1, $2, $3, $4, $5, 'CONFIRMED', 'DIRECT_WEB', 4200.00, 8400.00, 'Pilgrim family arriving by afternoon train.')
    `, [guest3.rows[0].id, roomMap['301'], typeMap['FAMILY_ROOM'], tomorrowStr, in5DaysStr]);

    await client.query('COMMIT');
    console.log('✅ Seed data for Hotel Vihari Grand inserted successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
