const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { signToken } = require('../auth');
const { isValidEmail, isValidPassword } = require('../validate');

const router = express.Router();

// Blunts brute-force login attempts and spam signups.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later' },
});

// Customer / generic signup
router.post('/register', authLimiter, (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required' });
  }
  if (!isValidEmail(email)) return res.status(400).json({ error: 'Invalid email address' });
  if (!isValidPassword(password)) return res.status(400).json({ error: 'Password must be at least 8 characters' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const hash = bcrypt.hashSync(password, 10);
  try {
    const info = db
      .prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?,?,?,?,?)')
      .run(name, email.toLowerCase(), phone || null, hash, 'customer');

    const user = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(info.lastInsertRowid);
    const token = signToken(user);
    res.json({ token, user });
  } catch (err) {
    if (err.code && err.code.startsWith('SQLITE_CONSTRAINT')) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    throw err;
  }
});

// Driver self-registration: creates user (role=driver) + driver_profile (status=pending)
router.post('/register-driver', authLimiter, (req, res) => {
  const {
    name,
    email,
    phone,
    password,
    truck_type,
    truck_make,
    plate_number,
    capacity_kg,
    license_number,
  } = req.body;

  if (!name || !email || !password || !truck_type || !plate_number) {
    return res.status(400).json({ error: 'name, email, password, truck_type and plate_number are required' });
  }
  if (!isValidEmail(email)) return res.status(400).json({ error: 'Invalid email address' });
  if (!isValidPassword(password)) return res.status(400).json({ error: 'Password must be at least 8 characters' });

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const hash = bcrypt.hashSync(password, 10);
  const txn = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?,?,?,?,?)')
      .run(name, email.toLowerCase(), phone || null, hash, 'driver');
    const userId = info.lastInsertRowid;
    db.prepare(
      `INSERT INTO driver_profiles (user_id, truck_type, truck_make, plate_number, capacity_kg, license_number, status)
       VALUES (?,?,?,?,?,?, 'pending')`
    ).run(userId, truck_type, truck_make || null, plate_number, capacity_kg || null, license_number || null);
    return userId;
  });

  let userId;
  try {
    userId = txn();
  } catch (err) {
    if (err.code && err.code.startsWith('SQLITE_CONSTRAINT')) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    throw err;
  }
  const user = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(userId);
  const profile = db.prepare('SELECT * FROM driver_profiles WHERE user_id = ?').get(userId);
  const token = signToken(user);
  res.json({ token, user, driverProfile: profile });
});

router.post('/login', authLimiter, (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = signToken(user);
  let driverProfile = null;
  if (user.role === 'driver') {
    driverProfile = db.prepare('SELECT * FROM driver_profiles WHERE user_id = ?').get(user.id);
  }
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
    driverProfile,
  });
});

router.get('/me', require('../auth').authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, name, email, phone, role FROM users WHERE id = ?').get(req.user.id);
  let driverProfile = null;
  if (user.role === 'driver') {
    driverProfile = db.prepare('SELECT * FROM driver_profiles WHERE user_id = ?').get(user.id);
  }
  res.json({ user, driverProfile });
});

module.exports = router;
