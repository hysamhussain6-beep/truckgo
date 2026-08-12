// Seeds a demo admin, a couple of approved drivers, one pending driver, and a customer.
// Run with: node src/seed.js
const bcrypt = require('bcryptjs');
const db = require('./db');

function upsertUser({ name, email, phone, password, role }) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return existing.id;
  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare('INSERT INTO users (name, email, phone, password_hash, role) VALUES (?,?,?,?,?)')
    .run(name, email, phone, hash, role);
  return info.lastInsertRowid;
}

// Central London-ish coordinates for a realistic demo map
const adminId = upsertUser({
  name: 'Ada Admin',
  email: 'admin@truckgo.demo',
  phone: '+44 7700 900000',
  password: 'admin123',
  role: 'admin',
});

const driver1Id = upsertUser({
  name: 'Dave Driver',
  email: 'dave@truckgo.demo',
  phone: '+44 7700 900001',
  password: 'driver123',
  role: 'driver',
});
if (!db.prepare('SELECT 1 FROM driver_profiles WHERE user_id = ?').get(driver1Id)) {
  db.prepare(
    `INSERT INTO driver_profiles (user_id, truck_type, truck_make, plate_number, capacity_kg, license_number, status, available, current_lat, current_lng, rating_avg, rating_count)
     VALUES (?, 'box', 'Ford Transit', 'LT19 XYZ', 3000, 'DL-88213', 'approved', 1, 51.5074, -0.1278, 4.8, 12)`
  ).run(driver1Id);
}

const driver2Id = upsertUser({
  name: 'Priya Patel',
  email: 'priya@truckgo.demo',
  phone: '+44 7700 900002',
  password: 'driver123',
  role: 'driver',
});
if (!db.prepare('SELECT 1 FROM driver_profiles WHERE user_id = ?').get(driver2Id)) {
  db.prepare(
    `INSERT INTO driver_profiles (user_id, truck_type, truck_make, plate_number, capacity_kg, license_number, status, available, current_lat, current_lng, rating_avg, rating_count)
     VALUES (?, 'pickup', 'Toyota Hilux', 'PK21 ABC', 1000, 'DL-77102', 'approved', 1, 51.515, -0.09, 4.9, 20)`
  ).run(driver2Id);
}

const driver3Id = upsertUser({
  name: 'Sam Newguy',
  email: 'sam@truckgo.demo',
  phone: '+44 7700 900003',
  password: 'driver123',
  role: 'driver',
});
if (!db.prepare('SELECT 1 FROM driver_profiles WHERE user_id = ?').get(driver3Id)) {
  db.prepare(
    `INSERT INTO driver_profiles (user_id, truck_type, truck_make, plate_number, capacity_kg, license_number, status, available, current_lat, current_lng)
     VALUES (?, 'large', 'MAN TGX', 'LG22 LRG', 10000, 'DL-55001', 'pending', 1, 51.49, -0.14)`
  ).run(driver3Id);
}

const customerId = upsertUser({
  name: 'Chris Customer',
  email: 'chris@truckgo.demo',
  phone: '+44 7700 900010',
  password: 'customer123',
  role: 'customer',
});

console.log('Seed complete:');
console.log('  Admin    -> admin@truckgo.demo / admin123');
console.log('  Driver 1 -> dave@truckgo.demo / driver123 (approved, box truck)');
console.log('  Driver 2 -> priya@truckgo.demo / driver123 (approved, pickup)');
console.log('  Driver 3 -> sam@truckgo.demo / driver123 (pending approval, large truck)');
console.log('  Customer -> chris@truckgo.demo / customer123');
