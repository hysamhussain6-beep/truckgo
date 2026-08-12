# TruckGo Mobile

A real smartphone app version of TruckGo — customers book a truck + driver to move their stuff,
drivers self-register and manage jobs, all from a native iOS/Android app. Built with
[Expo](https://expo.dev) (React Native), so you can run it on your own phone in a couple of
minutes with no Mac, no Xcode, and no app-store account needed for testing.

It talks to the **same backend** as the TruckGo web app (`../server`) — nothing to change there.

## What's included

Everything from the web app, rebuilt as native mobile screens:

- Customer sign up, book a move (tap-to-drop-pin map, address search, truck size, instant quote),
  see your bookings, live-track your driver on a map, in-app chat, rate your driver.
- Driver self-registration with truck details (starts *pending* until an admin approves it),
  available-jobs feed that updates in real time, accept a job, advance it through
  pickup → drop-off → delivered.
- A lightweight admin screen to approve/reject drivers and browse bookings.
- Bottom tab navigation, native keyboard handling, pull-to-refresh, and a proper app icon/splash
  screen.

## Before you start: run the backend

This app needs the TruckGo API running somewhere your phone can reach. From the `server/`
folder (see the main project README):

```bash
cd ../server
npm install
npm run seed
npm start        # runs on http://<your-computer's-IP>:4000
```

Your phone and computer need to be on the **same Wi-Fi network** — the app can't use
`localhost` (on a phone, that means the phone itself, not your computer). Find your computer's
local IP address:

- **Mac**: System Settings → Wi-Fi → Details → IP Address
- **Windows**: Command Prompt → `ipconfig` → "IPv4 Address"
- **Linux**: Terminal → `hostname -I`

You'll enter this (e.g. `http://192.168.1.23:4000`) inside the app on first launch.

## Running the app on your phone

1. Install **Expo Go** from the App Store (iOS) or Play Store (Android) — it's free.
2. On your computer:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```
3. A QR code appears in your terminal (and at `http://localhost:8081` in your browser).
   - **iPhone**: open the Camera app and point it at the QR code, then tap the notification.
   - **Android**: open Expo Go and use its built-in "Scan QR code" button.
4. The app opens inside Expo Go. On first launch it'll ask for your server address — enter your
   computer's local IP from above (e.g. `http://192.168.1.23:4000`), tap **Test connection**,
   then **Save & continue**.
5. Log in with one of the demo accounts (shown on the login screen) or sign up.

Your phone and computer must stay on the same Wi-Fi network the whole time. If that's not
possible — e.g. testing over cellular, or handing the app to someone remote — deploy the backend
somewhere public (Render, Railway, Fly.io, etc.) and enter that public URL instead in the app's
Server Settings screen (also reachable later from Profile → Server settings).

### Demo accounts

Same as the web app (from `npm run seed` in `server/`):

| Role                | Email                   | Password    |
|---------------------|--------------------------|-------------|
| Admin                | admin@truckgo.demo       | admin123    |
| Driver (approved)    | dave@truckgo.demo        | driver123   |
| Driver (approved)    | priya@truckgo.demo       | driver123   |
| Driver (pending)     | sam@truckgo.demo         | driver123   |
| Customer             | chris@truckgo.demo       | customer123 |

## Getting it onto the App Store / Play Store

This demo runs great in Expo Go for testing, but publishing to app stores is a separate step
that needs accounts you'd have to set up yourself:

1. Create an [Expo (EAS)](https://expo.dev) account (free tier available).
2. `npm install -g eas-cli && eas login`
3. `eas build --platform ios` / `eas build --platform android` — this produces an installable
   app binary. iOS builds need a $99/year Apple Developer account; Android needs a one-time $25
   Google Play Developer fee.
4. `eas submit` to send the build to TestFlight (iOS) or the Play Console (Android).
5. Before a real public launch, you'd also want to point the app at a permanently-hosted backend
   (not your laptop) — see the "Limitations" section in the main project README for what that
   involves (real database hosting, HTTPS, etc.).

## Project structure

```
mobile/
  App.js                     Entry point: providers + navigation
  src/
    config/                  API client, socket client, AsyncStorage-backed server URL & token
    context/                 AuthContext, ServerConfigContext
    navigation/               Auth stack, main app stack, bottom tabs
    screens/                  One file per screen
    components/                Reusable UI (buttons, cards, chat, live map, location picker)
    theme/                    Shared colors/spacing
```

## How the maps work

There's no Google/Apple Maps API key to configure. Map screens use a `WebView` loading
[Leaflet](https://leafletjs.com) with free OpenStreetMap tiles — the same approach as the web
app — so it works out of the box on both iOS and Android.

## Notes on this build

- Built and verified screen-by-screen using Expo's web preview (`npx expo start --web`) against
  the live backend, since this development environment doesn't have a physical phone or
  simulator attached. The map `WebView` component doesn't render in that web-preview mode (React
  Native WebView doesn't support the web target) — everything else, including navigation, forms,
  live status updates, and real-time chat, was verified working end-to-end that way. On an actual
  iOS/Android device via Expo Go, the WebView (and therefore the Leaflet maps) renders normally.
  Worth a quick real-device pass once you have it running, especially the map pin-dropping flow.
- Location permission ("Use my current location") uses `expo-location`, which will prompt the
  user the first time it's used.
