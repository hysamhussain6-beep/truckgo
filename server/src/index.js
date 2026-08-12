require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const driverRoutes = require('./routes/drivers');
const bookingRoutes = require('./routes/bookings');
const adminRoutes = require('./routes/admin');
const geocodeRoutes = require('./routes/geocode');
const { setupSockets, startSimulation } = require('./sockets');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.set('io', io);
app.set('startSimulation', (bookingId, phase) => startSimulation(io, bookingId, phase));

// Cross-origin embedder/resource policy are disabled because the app loads
// third-party OpenStreetMap tile images (no CORP headers from that host) and
// isn't relying on cross-origin isolation elsewhere. CSP style-src allows
// 'unsafe-inline' because Leaflet's DivIcon markers render via inline
// style="" attributes injected as raw HTML — moving that to external classes
// is a bigger refactor than this fix warrants.
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https://*.tile.openstreetmap.org'],
        connectSrc: ["'self'"],
      },
    },
  })
);

// In production the client is served same-origin (see below), so no
// cross-origin API access is needed. In dev, the client runs on a separate
// Vite port (5173) and needs CORS to reach the API on 4000.
app.use(cors(process.env.NODE_ENV === 'production' ? {} : { origin: true }));
app.use(express.json());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/api/health', (req, res) => res.json({ ok: true, name: 'TruckGo API' }));
app.use('/api/auth', authRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/geocode', geocodeRoutes);

// In production we optionally serve the built React app (client/dist) from
// this same server, so the whole thing deploys as a single web service with
// no separate frontend host and no CORS to worry about. Falls back to
// API-only mode (useful in local dev, or if you deploy the frontend
// elsewhere) when that build folder isn't present.
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
  console.log('Serving frontend build from', clientDist);
}

// Final error handler — guarantees a consistent JSON shape and that stack
// traces never reach the client, regardless of NODE_ENV.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: 'Internal server error' });
});

setupSockets(io);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`TruckGo API + sockets listening on http://localhost:${PORT}`);
});

// Let in-flight requests finish before Render (or any host) kills the
// process on redeploy/restart, instead of dropping them mid-request.
function shutdown() {
  console.log('Shutting down gracefully...');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
