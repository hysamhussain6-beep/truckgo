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

## Deploying it live

This turns your local prototype into a real website anyone can visit at a public URL — no more
"only works on my computer." The setup below deploys the backend and frontend together as a
single [Render](https://render.com) web service (Render serves the built React app *and* the
API/Socket.IO from one place, so there's no CORS setup and only one thing to deploy). A
`render.yaml` file is already included in this project, pre-configured for this.

This step needs **your own Render account** and (for the persistent-data option) a card on
file — that part isn't something I can do for you, but here's exactly what to click.

### Step 1 — Put the code on GitHub

Render deploys from a Git repository you connect it to.

1. Create a new empty repository at [github.com/new](https://github.com/new) (don't initialize
   it with a README — this project already has one).
2. In the project folder on your computer:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git branch -M main
   git push -u origin main
   ```
   (This project is already a git repo with everything committed — you just need to add your
   GitHub repo as the remote and push.)

### Step 2 — Create the Render service

1. Sign up / log in at [render.com](https://render.com) (free, no card needed to start).
2. Click **New +** → **Blueprint**, and connect the GitHub repo you just pushed.
3. Render will detect `render.yaml` and show you a service called `truckgo` with the build/start
   commands, a `JWT_SECRET` it'll auto-generate, and a 1GB persistent disk already configured.
   Click **Apply**.
4. First deploy takes a few minutes (it builds the React app, then installs the backend). When
   it's done you'll get a URL like `https://truckgo-xxxx.onrender.com` — that's your live site.

### Step 3 — Add demo/admin data (optional)

Open the **Shell** tab on your Render service and run:
```bash
cd server && node src/seed.js
```
This creates the same demo accounts listed above. **For anything beyond a quick test, skip this
or change those passwords immediately after** — `admin123`, `driver123`, etc. are intentionally
simple and public (they're printed in this README). For real use, just sign up normally through
the live site instead.

### What this costs

The `render.yaml` here is set to Render's **Starter plan** so your data (users, bookings) sticks
around: **$7/month** for the service, plus **$0.25/GB/month** for the disk (1GB = $0.25) — about
**$7.25/month total**. Prices are Render's as of when this was written; check
[render.com/pricing](https://render.com/pricing) for current numbers.

If you just want a free link to show someone and don't care about data disappearing, you can use
Render's **free** plan instead — edit `render.yaml` before deploying: change `plan: starter` to
`plan: free` and delete the `disk:` block (Render's free tier doesn't support persistent disks).
Trade-offs: it spins down after 15 minutes of no traffic (next visitor waits about a minute for
it to wake up), and **all data resets** whenever it spins down or you redeploy — fine for a demo
link, not for anything real.

### Step 4 — Point your phone app at the live server

Once deployed, open the mobile app → **Profile → Server settings** (or the first-launch screen)
and enter your Render URL instead of your computer's local IP. Now the phone app works from
anywhere, not just your home Wi-Fi.

### A few things to know before real traffic

- **Maps**: this app uses free OpenStreetMap tiles and their Nominatim address search. Both have
  fair-use limits meant for light traffic — fine for testing and small real use, but if this gets
  genuinely popular, switch to a paid tile/geocoding provider (Mapbox, MapTiler, Google) to avoid
  getting rate-limited.
- **Custom domain**: Render supports adding your own domain (e.g. `truckgo.com`) under the
  service's Settings → Custom Domains, with instructions for the DNS record to add at your
  registrar.
- **Other hosts work too**: nothing here is Render-specific except `render.yaml`. Railway,
  Fly.io, or a plain VPS all work the same way — install Node, run `cd client && npm run build`,
  then `cd server && npm start`, with `DATA_DIR` pointed at persistent storage.

## Limitations / what a production build would add

This is a scoped demo, not a production app. To take it further you'd want:

- **Real GPS**: drivers' phones streaming actual device location instead of the simulated
  straight-line movement between pickup/drop-off used here.
- **Real payments**: Stripe (or similar) for charging customers and paying out drivers, instead
  of the estimated price shown here.
- **Phone/ID verification**: SMS OTP for signup, and real document/ID checks for driver
  approval instead of an admin eyeballing typed-in details.
- **A database that scales**: SQLite (used here, see "Deploying it live" above for hosting it
  with persistent storage) is genuinely fine for low-to-moderate traffic, but a busy production
  app would want to move to Postgres/MySQL for concurrent write performance and easier backups.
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
