# TruckGo — "Uber for trucks" demo

A working prototype of a moving/hauling marketplace: customers book a truck + driver to move
their stuff, and truck owners self-register as drivers. Built as a full-stack demo with live
GPS-style tracking and in-app chat — with both a web app and a real smartphone app (iOS/Android
via Expo), sharing the same backend.

This is a **demo/prototype**, not a production system: it uses a local SQLite database, fake
(simulated) GPS movement instead of real device GPS, and no real payments — see **Limitations**
below for what you'd need to add to go live.

**Want the phone app?** See [`mobile/README.md`](./mobile/README.md) — it runs on your own phone
in a couple of minutes via the free Expo Go app, no app-store account needed for testing.

## What's included

- **Customers** sign up, drop pickup/drop-off pins on a map, pick a truck size, get an instant
  price, and book a move.
- **Drivers** self-register with their truck details (type, plate, capacity) — their profile
  starts as *pending* until an admin approves it.
- **Live matching**: open job requests are broadcast in real time to available drivers; first to
  accept gets the job (like Uber's dispatch model).
- **Live tracking**: once a driver starts a job, their truck icon visibly moves across the map
  toward the pickup, then the drop-off (simulated movement — see Limitations).
- **In-app chat**: customer and driver can message each other in real time for each booking.
- **Admin dashboard**: approve/reject driver registrations, and view all users/bookings.
- **Ratings**: customers rate their driver after delivery.

## Tech stack

- **Backend**: Node.js, Express, SQLite (`better-sqlite3`), Socket.IO (real-time chat + tracking),
  JWT auth, bcrypt password hashing.
- **Frontend**: React (Vite), Tailwind CSS, React Router, Leaflet (OpenStreetMap) for maps,
  Socket.IO client, Axios.

## Project structure

```
truckgo/
  server/     Express API + Socket.IO + SQLite database
  client/     React frontend (Vite) — the website
  mobile/     Expo (React Native) app — the phone app, see mobile/README.md
```

## Running it locally

You'll need [Node.js](https://nodejs.org) 18+ installed.

### 1. Backend

```bash
cd server
npm install
npm run seed     # creates demo accounts (see below)
npm start         # runs on http://localhost:4000
```

### 2. Frontend (in a second terminal)

```bash
cd client
npm install
npm run dev        # runs on http://localhost:5173
```

Open **http://localhost:5173** in your browser. The frontend expects the API at
`http://localhost:4000` — change `client/.env` (`VITE_API_URL`) if you run the backend elsewhere.

Maps use OpenStreetMap tiles loaded from the browser, and the address search box calls
OpenStreetMap's Nominatim geocoder through a small backend proxy — both need normal internet
access. If a network blocks them, map tiles won't render, but you can still drop pins by clicking
the map and everything else works.

### Demo accounts

Seeded by `npm run seed` (password shown is for that account only):

| Role                | Email                   | Password    |
|---------------------|--------------------------|-------------|
| Admin                | admin@truckgo.demo       | admin123    |
| Driver (approved)    | dave@truckgo.demo        | driver123   |
| Driver (approved)    | priya@truckgo.demo       | driver123   |
| Driver (pending)     | sam@truckgo.demo         | driver123   |
| Customer             | chris@truckgo.demo       | customer123 |

The login page also has one-click buttons to fill these in.

### Suggested demo flow

1. Log in as **Chris** (customer) → "Book a move" → drop a pickup pin and a drop-off pin on the
   map → pick a truck size → submit.
2. Open a second browser (or incognito window) and log in as **Dave** (driver) → accept the open
   job from "Available jobs".
3. On Dave's booking page, click "Start driving to pickup" — watch the truck icon move on both
   Dave's and Chris's map in real time, and try the chat box.
4. Advance the job through pickup → drop-off → delivered. Chris can then rate Dave.
5. Log in as **Ada** (admin) to see the pending driver **Sam**, approve him, and browse all
   users/bookings.
6. Try registering a brand-new driver from the landing page ("Drive & earn") to see the
   pending-approval flow.

## Limitations / what a production build would add

This is a scoped demo, not a production app. To take it further you'd want:

- **Real GPS**: drivers' phones streaming actual device location instead of the simulated
  straight-line movement between pickup/drop-off used here.
- **Real payments**: Stripe (or similar) for charging customers and paying out drivers, instead
  of the estimated price shown here.
- **Phone/ID verification**: SMS OTP for signup, and real document/ID checks for driver
  approval instead of an admin eyeballing typed-in details.
- **Production database & hosting**: swap SQLite for Postgres/MySQL, and deploy the API and
  frontend somewhere (Render, Fly.io, Vercel, etc.) with HTTPS.
- **Push notifications** for job offers, and a native mobile app for drivers.
- **Better matching**: match by real driver proximity/ETA rather than "first to accept."

## Pricing model (for reference)

Each truck type has a base fare + per-km rate (see `server/src/pricing.js`):

| Truck type | Capacity  | Base fare | Per km |
|------------|-----------|-----------|--------|
| Mini       | 500 kg    | £5        | £1.20  |
| Pickup     | 1,000 kg  | £8        | £1.60  |
| Box        | 3,000 kg  | £15       | £2.20  |
| Large      | 10,000 kg | £30       | £3.50  |

Distance is calculated as straight-line (haversine) distance between pickup and drop-off — easy
to swap for a real routing API (e.g. OSRM, Google Directions) for road-distance pricing.
