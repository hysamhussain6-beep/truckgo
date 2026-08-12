require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const morgan = require('morgan');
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

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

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

setupSockets(io);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`TruckGo API + sockets listening on http://localhost:${PORT}`);
});
