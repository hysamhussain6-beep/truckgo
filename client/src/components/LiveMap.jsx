import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import { coloredIcon, truckIcon } from '../leafletIcons';

function FitBounds({ points }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (points.length && !done.current) {
      map.fitBounds(points, { padding: [40, 40] });
      done.current = true;
    }
  }, [points, map]);
  return null;
}

export default function LiveMap({ pickup, dropoff, driverPos, height = '18rem' }) {
  const points = useMemo(() => {
    const pts = [];
    if (pickup) pts.push([pickup.lat, pickup.lng]);
    if (dropoff) pts.push([dropoff.lat, dropoff.lng]);
    return pts;
  }, [pickup, dropoff]);

  const center = points[0] || [51.5074, -0.1278];

  return (
    <div className="overflow-hidden rounded-xl border border-ink-200" style={{ height }}>
      <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.length === 2 && <Polyline positions={points} pathOptions={{ color: '#a2a8ab', dashArray: '6 8', weight: 3 }} />}
        {pickup && <Marker position={[pickup.lat, pickup.lng]} icon={coloredIcon('#1fae57')} />}
        {dropoff && <Marker position={[dropoff.lat, dropoff.lng]} icon={coloredIcon('#26282a')} />}
        {driverPos && <Marker position={[driverPos.lat, driverPos.lng]} icon={truckIcon()} />}
        <FitBounds points={points} />
      </MapContainer>
    </div>
  );
}
