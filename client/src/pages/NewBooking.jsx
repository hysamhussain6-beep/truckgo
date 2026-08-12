import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import LocationPicker from '../components/LocationPicker';

const LONDON = [51.5074, -0.1278];

export default function NewBooking() {
  const [truckTypes, setTruckTypes] = useState({});
  const [truckType, setTruckType] = useState('');
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);
  const [notes, setNotes] = useState('');
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/drivers/truck-types').then((res) => {
      setTruckTypes(res.data);
      const first = Object.keys(res.data)[0];
      if (first) setTruckType(first);
    });
  }, []);

  useEffect(() => {
    if (pickup && dropoff && truckType) {
      api
        .get('/bookings/quote', {
          params: {
            truck_type: truckType,
            pickup_lat: pickup.lat,
            pickup_lng: pickup.lng,
            dropoff_lat: dropoff.lat,
            dropoff_lng: dropoff.lng,
          },
        })
        .then((res) => setQuote(res.data))
        .catch(() => setQuote(null));
    } else {
      setQuote(null);
    }
  }, [pickup, dropoff, truckType]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!pickup || !dropoff) {
      setError('Please set both a pickup and a drop-off location.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        truck_type: truckType,
        pickup_address: pickup.address,
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        dropoff_address: dropoff.address,
        dropoff_lat: dropoff.lat,
        dropoff_lng: dropoff.lng,
        notes,
      });
      navigate(`/bookings/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold text-ink-950">Book a move</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <LocationPicker label="Pickup location" color="#1fae57" value={pickup} onChange={setPickup} center={LONDON} />
        <LocationPicker
          label="Drop-off location"
          color="#26282a"
          value={dropoff}
          onChange={setDropoff}
          center={LONDON}
        />

        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">Truck size</label>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(truckTypes).map(([key, t]) => (
              <button
                type="button"
                key={key}
                onClick={() => setTruckType(key)}
                className={`rounded-xl border p-3 text-left text-sm transition ${
                  truckType === key
                    ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500'
                    : 'border-ink-200 hover:border-ink-300'
                }`}
              >
                <div className="font-semibold text-ink-900">{t.label}</div>
                <div className="text-xs text-ink-400">
                  Base £{t.base} + £{t.perKm}/km
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">Notes for the driver (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="e.g. 2 sofas, a fridge, and 10 boxes. Second floor, no lift."
            className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>

        {quote && (
          <div className="rounded-xl bg-ink-950 p-4 text-white">
            <div className="text-xs uppercase tracking-wide text-ink-300">Estimated price</div>
            <div className="mt-1 text-2xl font-extrabold text-brand-400">£{quote.price.toFixed(2)}</div>
            <div className="text-xs text-ink-300">{quote.distance_km} km</div>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          disabled={submitting || !pickup || !dropoff}
          className="w-full rounded-full bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {submitting ? 'Requesting…' : 'Request this move'}
        </button>
      </form>
    </div>
  );
}
