// Shared Leaflet (OpenStreetMap) HTML used inside a WebView. Avoids needing a
// Google/Apple Maps API key — matches the approach used by the TruckGo web app.

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

const BASE_STYLE = `
  html, body, #map { height: 100%; margin: 0; padding: 0; background: #f6f7f7; }
  .pin { width: 22px; height: 22px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
         border: 2px solid white; box-shadow: 0 1px 4px rgba(0,0,0,.4); }
`;

export function pickerHtml({ centerLat, centerLng, initialLat, initialLng, color = '#1fae57' }) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="${LEAFLET_CSS}" />
  <style>${BASE_STYLE}</style>
</head>
<body>
  <div id="map"></div>
  <script src="${LEAFLET_JS}"></script>
  <script>
    const map = L.map('map', { zoomControl: true }).setView([${centerLat}, ${centerLng}], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const icon = L.divIcon({
      className: 'pin-wrap',
      html: '<div class="pin" style="background:${color}"></div>',
      iconSize: [22, 22],
      iconAnchor: [11, 22],
    });

    let marker = null;

    function setMarker(lat, lng, recenter) {
      if (marker) { marker.setLatLng([lat, lng]); }
      else { marker = L.marker([lat, lng], { icon }).addTo(map); }
      if (recenter) map.setView([lat, lng], Math.max(map.getZoom(), 13));
    }

    ${initialLat != null ? `setMarker(${initialLat}, ${initialLng}, true);` : ''}

    map.on('click', function (e) {
      setMarker(e.latlng.lat, e.latlng.lng, false);
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'pick', lat: e.latlng.lat, lng: e.latlng.lng }));
    });

    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
  </script>
</body>
</html>`;
}

export function liveMapHtml({ pickup, dropoff, driverPos }) {
  const pts = [pickup, dropoff].filter(Boolean).map((p) => `[${p.lat}, ${p.lng}]`);
  const centerLat = pickup ? pickup.lat : 51.5074;
  const centerLng = pickup ? pickup.lng : -0.1278;

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="${LEAFLET_CSS}" />
  <style>${BASE_STYLE}
    .truck { font-size: 22px; filter: drop-shadow(0 1px 3px rgba(0,0,0,.5)); }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="${LEAFLET_JS}"></script>
  <script>
    const map = L.map('map', { zoomControl: true }).setView([${centerLat}, ${centerLng}], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    function pin(color) {
      return L.divIcon({
        className: 'pin-wrap',
        html: '<div class="pin" style="background:' + color + '"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 22],
      });
    }
    const truckIcon = L.divIcon({ className: 'truck-wrap', html: '<div class="truck">🚚</div>', iconSize: [26,26], iconAnchor: [13,13] });

    let driverMarker = null;
    const points = [];

    ${pickup ? `L.marker([${pickup.lat}, ${pickup.lng}], { icon: pin('#1fae57') }).addTo(map); points.push([${pickup.lat}, ${pickup.lng}]);` : ''}
    ${dropoff ? `L.marker([${dropoff.lat}, ${dropoff.lng}], { icon: pin('#26282a') }).addTo(map); points.push([${dropoff.lat}, ${dropoff.lng}]);` : ''}
    ${pickup && dropoff ? `L.polyline(points, { color: '#a2a8ab', dashArray: '6 8', weight: 3 }).addTo(map);` : ''}
    if (points.length) { map.fitBounds(points, { padding: [30, 30] }); }

    function updateDriver(lat, lng) {
      if (driverMarker) { driverMarker.setLatLng([lat, lng]); }
      else { driverMarker = L.marker([lat, lng], { icon: truckIcon }).addTo(map); }
    }

    ${driverPos ? `updateDriver(${driverPos.lat}, ${driverPos.lng});` : ''}

    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
  </script>
</body>
</html>`;
}
