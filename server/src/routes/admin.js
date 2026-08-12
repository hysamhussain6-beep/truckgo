const express = require('express');
const db = require('../db');
const { authMiddleware, requireRole } = require('../auth');

const router = express.Router();
router.use(authMiddleware, requireRole('admin'));

router.get('/drivers', (req, res) => {
  const status = req.query.status;
  let rows;
  if (status) {
    rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, dp.* FROM users u
         JOIN driver_profiles dp ON dp.user_id = u.id WHERE dp.status = ? ORDER BY dp.created_at DESC`
      )
      .all(status);
  } else {
    rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, dp.* FROM users u
         JOIN driver_profiles dp ON dp.user_id = u.id ORDER BY dp.created_at DESC`
      )
      .all();
  }
  res.json(rows);
});

router.post('/drivers/:userId/approve', (req, res) => {
  db.prepare(`UPDATE driver_profiles SET status = 'approved' WHERE user_id = ?`).run(req.params.userId);
  res.json({ ok: true });
});

router.post('/drivers/:userId/reject', (req, res) => {
  db.prepare(`UPDATE driver_profiles SET status = 'rejected' WHERE user_id = ?`).run(req.params.userId);
  res.json({ ok: true });
});

router.get('/users', (req, res) => {
  const rows = db.prepare('SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC').all();
  res.json(rows);
});

router.get('/bookings', (req, res) => {
  const rows = db
    .prepare(
      `SELECT b.*, cu.name as customer_name, du.name as driver_name
       FROM bookings b JOIN users cu ON cu.id = b.customer_id
       LEFT JOIN users du ON du.id = b.driver_id
       ORDER BY b.created_at DESC`
    )
    .all();
  res.json(rows);
});

router.get('/stats', (req, res) => {
  const users = db.prepare('SELECT role, COUNT(*) c FROM users GROUP BY role').all();
  const bookings = db.prepare('SELECT status, COUNT(*) c FROM bookings GROUP BY status').all();
  const pendingDrivers = db.prepare(`SELECT COUNT(*) c FROM driver_profiles WHERE status='pending'`).get().c;
  res.json({ users, bookings, pendingDrivers });
});

module.exports = router;
