const express = require('express');
const db = require('../db');
const { authMiddleware, requireRole } = require('../auth');
const { haversineKm, estimatePrice, TRUCK_TYPES } = require('../pricing');

const router = express.Router();

function bookingWithPeople(id) {
  const b = db
    .prepare(
      `SELECT b.*, cu.name as customer_name, cu.phone as customer_phone,
              du.name as driver_name, du.phone as driver_phone,
              dp.truck_type as driver_truck_type, dp.plate_number as driver_plate,
              dp.rating_avg as driver_rating
       FROM bookings b
       JOIN users cu ON cu.id = b.customer_id
       LEFT JOIN users du ON du.id = b.driver_id
       LEFT JOIN driver_profiles dp ON dp.user_id = b.driver_id
       WHERE b.id = ?`
    )
    .get(id);
  return b;
}

// POST /api/bookings — customer creates a move request
router.post('/', authMiddleware, requireRole('customer'), (req, res) => {
  const {
    truck_type,
    pickup_address,
    pickup_lat,
    pickup_lng,
    dropoff_address,
    dropoff_lat,
    dropoff_lng,
    notes,
  } = req.body;

  if (
    !truck_type ||
    !TRUCK_TYPES[truck_type] ||
    !pickup_address ||
    pickup_lat === undefined ||
    pickup_lng === undefined ||
    !dropoff_address ||
    dropoff_lat === undefined ||
    dropoff_lng === undefined
  ) {
    return res.status(400).json({ error: 'Missing or invalid booking fields' });
  }
  if (notes && String(notes).length > 500) {
    return res.status(400).json({ error: 'Notes must be 500 characters or fewer' });
  }

  const distance_km = Math.round(haversineKm(pickup_lat, pickup_lng, dropoff_lat, dropoff_lng) * 100) / 100;
  const price = estimatePrice(truck_type, distance_km);

  const info = db
    .prepare(
      `INSERT INTO bookings
        (customer_id, truck_type, pickup_address, pickup_lat, pickup_lng,
         dropoff_address, dropoff_lat, dropoff_lng, distance_km, price, notes, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?, 'requested')`
    )
    .run(
      req.user.id,
      truck_type,
      pickup_address,
      pickup_lat,
      pickup_lng,
      dropoff_address,
      dropoff_lat,
      dropoff_lng,
      distance_km,
      price,
      notes || null
    );

  const booking = bookingWithPeople(info.lastInsertRowid);
  const io = req.app.get('io');
  io.to('drivers').emit('new_job', booking);
  res.status(201).json(booking);
});

router.get('/quote', (req, res) => {
  const { truck_type, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng } = req.query;
  if (!truck_type || !TRUCK_TYPES[truck_type]) return res.status(400).json({ error: 'Invalid truck_type' });
  const lat1 = parseFloat(pickup_lat),
    lng1 = parseFloat(pickup_lng),
    lat2 = parseFloat(dropoff_lat),
    lng2 = parseFloat(dropoff_lng);
  if ([lat1, lng1, lat2, lng2].some((n) => Number.isNaN(n))) {
    return res.status(400).json({ error: 'Invalid coordinates' });
  }
  const distance_km = Math.round(haversineKm(lat1, lng1, lat2, lng2) * 100) / 100;
  const price = estimatePrice(truck_type, distance_km);
  res.json({ distance_km, price });
});

router.get('/mine', authMiddleware, requireRole('customer'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT b.*, du.name as driver_name, du.phone as driver_phone, dp.plate_number as driver_plate
       FROM bookings b
       LEFT JOIN users du ON du.id = b.driver_id
       LEFT JOIN driver_profiles dp ON dp.user_id = b.driver_id
       WHERE b.customer_id = ? ORDER BY b.created_at DESC`
    )
    .all(req.user.id);
  res.json(rows);
});

router.get('/:id', authMiddleware, (req, res) => {
  const booking = bookingWithPeople(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  const isParty =
    booking.customer_id === req.user.id || booking.driver_id === req.user.id || req.user.role === 'admin';
  if (!isParty) return res.status(403).json({ error: 'Forbidden' });
  res.json(booking);
});

// Driver accepts an open request
router.post('/:id/accept', authMiddleware, requireRole('driver'), (req, res) => {
  const profile = db.prepare('SELECT * FROM driver_profiles WHERE user_id = ?').get(req.user.id);
  if (!profile || profile.status !== 'approved') {
    return res.status(403).json({ error: 'Driver not approved yet' });
  }
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  if (booking.status !== 'requested' || booking.driver_id) {
    return res.status(409).json({ error: 'Booking already taken or not open' });
  }
  db.prepare(
    `UPDATE bookings SET driver_id = ?, status = 'accepted', driver_lat = ?, driver_lng = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(req.user.id, profile.current_lat, profile.current_lng, booking.id);

  const updated = bookingWithPeople(booking.id);
  const io = req.app.get('io');
  io.to('drivers').emit('job_taken', { id: booking.id });
  io.to(`booking_${booking.id}`).emit('booking_update', updated);
  io.to(`user_${booking.customer_id}`).emit('booking_update', updated);
  res.json(updated);
});

const NEXT_STATUS = {
  accepted: 'en_route_pickup',
  en_route_pickup: 'picked_up',
  picked_up: 'en_route_dropoff',
  en_route_dropoff: 'delivered',
};

// Driver advances job status
router.post('/:id/advance', authMiddleware, requireRole('driver'), (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  if (booking.driver_id !== req.user.id) return res.status(403).json({ error: 'Not your job' });
  const next = NEXT_STATUS[booking.status];
  if (!next) return res.status(409).json({ error: `Cannot advance from status ${booking.status}` });

  db.prepare(`UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(next, booking.id);
  const updated = bookingWithPeople(booking.id);
  const io = req.app.get('io');
  io.to(`booking_${booking.id}`).emit('booking_update', updated);
  io.to(`user_${booking.customer_id}`).emit('booking_update', updated);

  const sim = req.app.get('startSimulation');
  if (next === 'en_route_pickup' && sim) sim(booking.id, 'to_pickup');
  if (next === 'en_route_dropoff' && sim) sim(booking.id, 'to_dropoff');

  res.json(updated);
});

router.post('/:id/cancel', authMiddleware, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  const isParty = booking.customer_id === req.user.id || booking.driver_id === req.user.id;
  if (!isParty) return res.status(403).json({ error: 'Forbidden' });
  if (['delivered', 'cancelled'].includes(booking.status)) {
    return res.status(409).json({ error: 'Cannot cancel a finished booking' });
  }
  db.prepare(`UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?`).run(booking.id);
  const updated = bookingWithPeople(booking.id);
  const io = req.app.get('io');
  io.to(`booking_${booking.id}`).emit('booking_update', updated);
  io.to('drivers').emit('job_taken', { id: booking.id });
  res.json(updated);
});

router.post('/:id/rate', authMiddleware, requireRole('customer'), (req, res) => {
  const { rating, comment } = req.body;
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking || booking.customer_id !== req.user.id) return res.status(404).json({ error: 'Not found' });
  if (booking.status !== 'delivered') return res.status(409).json({ error: 'Booking not completed yet' });
  db.prepare('INSERT OR REPLACE INTO ratings (booking_id, rating, comment) VALUES (?,?,?)').run(
    booking.id,
    rating,
    comment || null
  );
  const stats = db
    .prepare(
      `SELECT AVG(r.rating) as avg, COUNT(*) as cnt FROM ratings r
       JOIN bookings b ON b.id = r.booking_id WHERE b.driver_id = ?`
    )
    .get(booking.driver_id);
  db.prepare('UPDATE driver_profiles SET rating_avg = ?, rating_count = ? WHERE user_id = ?').run(
    Math.round(stats.avg * 10) / 10,
    stats.cnt,
    booking.driver_id
  );
  res.json({ ok: true });
});

// Chat
router.get('/:id/messages', authMiddleware, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Not found' });
  const isParty =
    booking.customer_id === req.user.id || booking.driver_id === req.user.id || req.user.role === 'admin';
  if (!isParty) return res.status(403).json({ error: 'Forbidden' });
  const rows = db
    .prepare(
      `SELECT m.*, u.name as sender_name, u.role as sender_role FROM messages m
       JOIN users u ON u.id = m.sender_id WHERE m.booking_id = ? ORDER BY m.created_at ASC`
    )
    .all(req.params.id);
  res.json(rows);
});

module.exports = router;
