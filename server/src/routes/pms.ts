import { Router } from 'express';
import { query, getClient } from '../db/index.js';
import { z } from 'zod';

const router = Router();

// 1. Get all rooms with category info
router.get('/rooms', async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        r.id,
        r.room_number,
        r.floor_number,
        r.status,
        rt.id AS room_type_id,
        rt.name AS room_type_name,
        rt.code AS room_type_code,
        rt.base_price
      FROM rooms r
      JOIN room_types rt ON r.room_type_id = rt.id
      ORDER BY r.floor_number ASC, r.room_number ASC;
    `);

    res.json({ success: true, count: result.rowCount, data: result.rows });
  } catch (error: any) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. Tape Chart Data Aggregator API
router.get('/tape-chart', async (req, res) => {
  try {
    const startDateParam = req.query.startDate as string;
    const endDateParam = req.query.endDate as string;

    // Default to a 14-day window around today if not provided
    const today = new Date();
    const defaultStart = new Date(today);
    defaultStart.setDate(defaultStart.getDate() - 3);

    const defaultEnd = new Date(today);
    defaultEnd.setDate(defaultEnd.getDate() + 11);

    const startDate = startDateParam || defaultStart.toISOString().split('T')[0];
    const endDate = endDateParam || defaultEnd.toISOString().split('T')[0];

    // Fetch all rooms
    const roomsResult = await query(`
      SELECT 
        r.id AS room_id,
        r.room_number,
        r.floor_number,
        r.status AS room_clean_status,
        rt.id AS room_type_id,
        rt.name AS room_type_name,
        rt.code AS room_type_code,
        rt.base_price
      FROM rooms r
      JOIN room_types rt ON r.room_type_id = rt.id
      ORDER BY r.floor_number ASC, r.room_number ASC;
    `);

    // Fetch reservations overlapping date range
    const resResult = await query(`
      SELECT 
        res.id AS reservation_id,
        res.booking_reference,
        res.guest_id,
        res.room_id,
        res.room_type_id,
        res.check_in,
        res.check_out,
        res.status AS reservation_status,
        res.source AS booking_source,
        res.room_rate_per_night,
        res.total_amount,
        res.notes,
        g.full_name AS guest_name,
        g.phone AS guest_phone,
        g.email AS guest_email,
        g.city AS guest_city
      FROM reservations res
      JOIN guests g ON res.guest_id = g.id
      WHERE res.status IN ('CONFIRMED', 'CHECKED_IN')
        AND (res.check_in < $2 AND res.check_out > $1)
      ORDER BY res.check_in ASC;
    `, [startDate, endDate]);

    res.json({
      success: true,
      meta: { startDate, endDate },
      rooms: roomsResult.rows,
      reservations: resResult.rows,
    });
  } catch (error: any) {
    console.error('Error fetching tape chart data:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Zod Schema for Walk-In Check-In Request
const WalkInSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(10),
  email: z.string().email().optional().or(z.literal('')),
  idType: z.enum(['AADHAAR', 'PASSPORT', 'DRIVING_LICENSE', 'VOTER_ID']).default('AADHAAR'),
  idNumber: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  roomId: z.string().uuid(),
  roomTypeId: z.string().uuid(),
  checkIn: z.string(),
  checkOut: z.string(),
  roomRatePerNight: z.number().positive(),
  notes: z.string().optional(),
});

// 3. Concurrency-Safe Walk-In Check-In API
router.post('/reservations/walk-in', async (req, res) => {
  const parseResult = WalkInSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ success: false, errors: parseResult.error.format() });
  }

  const data = parseResult.data;
  const client = await getClient();

  try {
    await client.query('BEGIN');

    // 1. Lock Target Room
    const roomLockRes = await client.query(
      `SELECT id, room_number, status FROM rooms WHERE id = $1 FOR UPDATE;`,
      [data.roomId]
    );

    if (roomLockRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Selected room not found.' });
    }

    const room = roomLockRes.rows[0];
    if (room.status === 'MAINTENANCE') {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Room is currently under maintenance.' });
    }

    // 2. Check overlap collision with SELECT FOR UPDATE
    const overlapRes = await client.query(`
      SELECT id, booking_reference FROM reservations 
      WHERE room_id = $1 
        AND status IN ('CONFIRMED', 'CHECKED_IN')
        AND (check_in < $3 AND check_out > $2)
      FOR UPDATE;
    `, [data.roomId, data.checkIn, data.checkOut]);

    if ((overlapRes.rowCount ?? 0) > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        success: false,
        message: `Conflict detected: Room ${room.room_number} is already booked for these dates (Ref: ${overlapRes.rows[0].booking_reference}).`,
      });
    }

    // 3. Create or Find Guest
    let guestId: string;
    const existingGuest = await client.query(`SELECT id FROM guests WHERE phone = $1;`, [data.phone]);
    if ((existingGuest.rowCount ?? 0) > 0) {
      guestId = existingGuest.rows[0].id;
    } else {
      const newGuest = await client.query(`
        INSERT INTO guests (full_name, phone, email, id_type, id_number, city, state)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id;
      `, [data.fullName, data.phone, data.email || null, data.idType, data.idNumber || null, data.city || null, data.state || null]);
      guestId = newGuest.rows[0].id;
    }

    // Calculate nights & total
    const cIn = new Date(data.checkIn);
    const cOut = new Date(data.checkOut);
    const nights = Math.max(1, Math.ceil((cOut.getTime() - cIn.getTime()) / (1000 * 3600 * 24)));
    const totalAmount = nights * data.roomRatePerNight;

    // Generate Booking Ref
    const bookingRef = `HVG-${Date.now().toString().substring(7)}-${Math.floor(100 + Math.random() * 900)}`;

    // 4. Create Reservation
    const newReservation = await client.query(`
      INSERT INTO reservations (
        booking_reference, guest_id, room_id, room_type_id,
        check_in, check_out, status, source,
        room_rate_per_night, total_amount, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, 'CHECKED_IN', 'WALK_IN', $7, $8, $9)
      RETURNING id, booking_reference;
    `, [bookingRef, guestId, data.roomId, data.roomTypeId, data.checkIn, data.checkOut, data.roomRatePerNight, totalAmount, data.notes || null]);

    // 5. Update Room Status to OCCUPIED
    await client.query(`UPDATE rooms SET status = 'OCCUPIED' WHERE id = $1;`, [data.roomId]);

    // 6. Create Initial Open Folio for Guest
    const invoiceNum = `INV-${newDateString()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const folioRes = await client.query(`
      INSERT INTO folios (reservation_id, invoice_number, total_taxable_amount, cgst_amount, sgst_amount, total_amount, balance_due)
      VALUES ($1, $2, $3, $4, $5, $6, $6)
      RETURNING id;
    `, [newReservation.rows[0].id, invoiceNum, totalAmount, totalAmount * 0.06, totalAmount * 0.06, totalAmount * 1.12]);

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: `Check-in completed successfully for Room ${room.room_number}!`,
      data: {
        reservationId: newReservation.rows[0].id,
        bookingReference: newReservation.rows[0].booking_reference,
        folioId: folioRes.rows[0].id,
        invoiceNumber: invoiceNum,
      },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Error during walk-in check-in:', error);
    res.status(500).json({ success: false, error: error.message });
  } finally {
    client.release();
  }
});

function newDateString() {
  const d = new Date();
  return `${d.getFullYear()}${(d.getMonth() + 1).toString().padStart(2, '0')}${d.getDate().toString().padStart(2, '0')}`;
}

export default router;
