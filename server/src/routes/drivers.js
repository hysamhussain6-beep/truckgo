const express = require('express');
const db = require('../db');
const { authMiddleware, requireRole } = require('../auth');
const { TRUCK_TYPES } = require('../pricing');

const router = express.Router();

router.get('/truck-types', (req, res) => {
  res.json(TRUCK_TYPES);
});

// Driver updates own profile (availability, location)
router.patch('/me', authMiddleware, requireRole('driver'), (req, res) => {
  const { available, current_lat, current_lng } = req.body;
  const fields = [];
  const vals = [];
  if (available !== undefined) {
    fields.push('available = ?');
    vals.push(available ? 1 : 0);
  }
  if (current_lat !== undefined) {
    fields.push('current_lat = ?');
    vals.push(current_lat);
  }
  if (current_lng !== undefined) {
    fields.push('current_lng = ?');
    vals.push(current_lng);
  }
  if (!fields.length) return res.status(400).json({ error: 'Nothing to update' });
  vals.push(req.user.id);
  db.prepare(`UPDATE driver_profiles SET ${fields.join(', ')} WHERE user_id = ?`).run(...vals);
  const profile = db.prepare('SELECT * FROM driver_profiles WHERE user_id = ?').get(req.user.id);
  res.json({ driverProfile: profile });
});

// List available job requests for an approved driver (bookings still 'requested', matching truck type)
router.get('/jobs/available', authMiddleware, requireRole('driver'), (req, res) => {
  const profile = db.prepare('SELECT * FROM driver_profiles WHERE user_id = ?').get(req.user.id);
  if (!profile || profile.status !== 'approved') {
    return res.status(403).json({ error: 'Driver not approved yet' });
  }
  const jobs = db
    .prepare(
      `SELECT b.*, u.name as customer_name, u.phone as customer_phone
       FROM bookings b JOIN users u ON u.id = b.customer_id
       WHERE b.status = 'requested' AND b.driver_id IS NULL
       ORDER BY b.created_at DESC`
    )
    .all();
  res.json(jobs);
});

router.get('/jobs/mine', authMiddleware, requireRole('driver'), (req, res) => {
  const jobs = db
    .prepare(
      `SELECT b.*, u.name as customer_name, u.phone as customer_phone
       FROM bookings b JOIN users u ON u.id = b.customer_id
       WHERE b.driver_id = ?
       ORDER BY b.created_at DESC`
    )
    .all(req.user.id);
  res.json(jobs);
});

module.exports = router;
