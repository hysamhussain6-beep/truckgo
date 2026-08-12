import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import api from '../api';
import { coloredIcon } from '../leafletIcons';

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) map.setView([lat, lng], map.getZoom());
  }, [lat, lng]);
  return null;
}

export default function LocationPicker({ label, color = '#1fae57', value, onChange, center }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get('/geocode/search', { params: { q: query } });
        setResults(res.data);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 450);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  function pick(lat, lng, address) {
    onChange({
      lat: Math.round(lat * 1e6) / 1e6,
      lng: Math.round(lng * 1e6) / 1e6,
      address: address || `Pinned location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    });
    setResults([]);
  }

  function useMyLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      pick(pos.coords.latitude, pos.coords.longitude, 'My current location');
    });
  }

  return (
    <div>
      <label className="mb-1 block text-sm font-semibold text-ink-700">{label}</label>
      <div className="relative mb-2">
        <input
          value={query || value?.address || ''}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search an address, or click the map / drop a pin below"
          className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        {searching && <span className="absolute right-3 top-2.5 text-xs text-ink-400">searching…</span>}
        {results.length > 0 && (
          <ul className="absolute z-[500] mt-1 w-full rounded-lg border border-ink-200 bg-white shadow-lg">
            {results.map((r, i) => (
              <li
                key={i}
                onClick={() => {
                  setQuery('');
                  pick(r.lat, r.lng, r.display_name);
                }}
                className="cursor-pointer px-3 py-2 text-sm hover:bg-brand-50"
              >
                {r.display_name}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="h-64 overflow-hidden rounded-xl border border-ink-200 sm:h-56">
        <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={(lat, lng) => pick(lat, lng)} />
          {value?.lat && <Marker position={[value.lat, value.lng]} icon={coloredIcon(color)} />}
          {value?.lat && <Recenter lat={value.lat} lng={value.lng} />}
        </MapContainer>
      </div>
      <div className="mt-1 flex items-center justify-between text-xs text-ink-400">
        <span>Click anywhere on the map to drop a pin.</span>
        <button
          type="button"
          onClick={useMyLocation}
          className="-my-2 py-2 font-semibold text-brand-700 hover:underline"
        >
          Use my current location
        </button>
      </div>
    </div>
  );
}
