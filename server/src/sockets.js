const jwt = require('jsonwebtoken');
const db = require('./db');
const { JWT_SECRET } = require('./auth');

const activeSimulations = new Map(); // bookingId -> interval handle

function setupSockets(io) {
  io.on('connection', (socket) => {
    let currentUser = null;

    socket.on('auth', (token) => {
      try {
        currentUser = jwt.verify(token, JWT_SECRET);
        socket.join(`user_${currentUser.id}`);
        if (currentUser.role === 'driver') socket.join('drivers');
        if (currentUser.role === 'admin') socket.join('admins');
      } catch (e) {
        // ignore bad token — socket just won't get personalized rooms
      }
    });

    socket.on('join_booking', (bookingId) => {
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
      if (!booking) return;
      if (
        currentUser &&
        (currentUser.role === 'admin' ||
          currentUser.id === booking.customer_id ||
          currentUser.id === booking.driver_id)
      ) {
        socket.join(`booking_${bookingId}`);
      }
    });

    socket.on('send_message', ({ bookingId, text }) => {
      if (!currentUser || !text || !text.trim()) return;
      const trimmed = text.trim().slice(0, 1000);
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
      if (!booking) return;
      const isParty = currentUser.id === booking.customer_id || currentUser.id === booking.driver_id;
      if (!isParty) return;
      const info = db
        .prepare('INSERT INTO messages (booking_id, sender_id, text) VALUES (?,?,?)')
        .run(bookingId, currentUser.id, trimmed);
      const msg = db
        .prepare(
          `SELECT m.*, u.name as sender_name, u.role as sender_role FROM messages m
           JOIN users u ON u.id = m.sender_id WHERE m.id = ?`
        )
        .get(info.lastInsertRowid);
      io.to(`booking_${bookingId}`).emit('new_message', msg);
    });

    // Manual driver location push (e.g. driver drags marker or uses "share my location")
    socket.on('driver_location_manual', ({ bookingId, lat, lng }) => {
      if (!currentUser || currentUser.role !== 'driver') return;
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return;
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
      if (!booking || booking.driver_id !== currentUser.id) return;
      db.prepare('UPDATE bookings SET driver_lat = ?, driver_lng = ? WHERE id = ?').run(lat, lng, bookingId);
      db.prepare('UPDATE driver_profiles SET current_lat = ?, current_lng = ? WHERE user_id = ?').run(
        lat,
        lng,
        currentUser.id
      );
      io.to(`booking_${bookingId}`).emit('driver_location', { bookingId, lat, lng });
    });

    socket.on('disconnect', () => {});
  });
}

// Simulates a driver's truck physically travelling toward pickup or dropoff,
// broadcasting incremental position updates so the customer sees live movement.
function startSimulation(io, bookingId, phase) {
  if (activeSimulations.has(bookingId)) {
    clearInterval(activeSimulations.get(bookingId));
    activeSimulations.delete(bookingId);
  }

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
  if (!booking) return;

  let startLat = booking.driver_lat;
  let startLng = booking.driver_lng;
  if (startLat === null || startLng === null || startLat === undefined || startLng === undefined) {
    // fall back to a point ~3km away so there's always visible movement
    startLat = booking.pickup_lat + 0.02;
    startLng = booking.pickup_lng + 0.02;
  }

  const targetLat = phase === 'to_pickup' ? booking.pickup_lat : booking.dropoff_lat;
  const targetLng = phase === 'to_pickup' ? booking.pickup_lng : booking.dropoff_lng;

  const STEPS = 24;
  const INTERVAL_MS = 1000;
  let step = 0;
  const dLat = (targetLat - startLat) / STEPS;
  const dLng = (targetLng - startLng) / STEPS;

  const handle = setInterval(() => {
    step += 1;
    const lat = startLat + dLat * step;
    const lng = startLng + dLng * step;

    db.prepare('UPDATE bookings SET driver_lat = ?, driver_lng = ? WHERE id = ?').run(lat, lng, bookingId);
    db.prepare(
      'UPDATE driver_profiles SET current_lat = ?, current_lng = ? WHERE user_id = (SELECT driver_id FROM bookings WHERE id = ?)'
    ).run(lat, lng, bookingId);

    io.to(`booking_${bookingId}`).emit('driver_location', { bookingId, lat, lng, phase, progress: step / STEPS });

    if (step >= STEPS) {
      clearInterval(handle);
      activeSimulations.delete(bookingId);
    }
  }, INTERVAL_MS);

  activeSimulations.set(bookingId, handle);
}

module.exports = { setupSockets, startSimulation };
