const express = require('express');
const fetch = require('node-fetch');
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Keeps our own server from hammering Nominatim's fair-use limits, and
// prevents this proxy from being abused as an open geocoding relay.
const geocodeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

// Simple proxy to OpenStreetMap Nominatim so the frontend can search addresses
// without CORS issues. Demo use only — respects Nominatim's usage policy with
// a custom User-Agent and light request rate from a single small app.
router.get('/search', geocodeLimiter, async (req, res) => {
  const q = req.query.q;
  if (!q || q.trim().length < 3) return res.json([]);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=0&limit=5&q=${encodeURIComponent(
      q
    )}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'TruckGo-Demo/1.0 (educational demo project)' },
    });
    if (!resp.ok) throw new Error(`Nominatim status ${resp.status}`);
    const data = await resp.json();
    const results = data.map((d) => ({
      display_name: d.display_name,
      lat: parseFloat(d.lat),
      lng: parseFloat(d.lon),
    }));
    res.json(results);
  } catch (e) {
    console.error('Geocode error', e.message);
    res.json([]); // fail soft — frontend allows manual lat/lng entry as fallback
  }
});

module.exports = router;
