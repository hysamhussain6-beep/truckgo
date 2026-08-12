import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';

export default function CustomerDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await api.get('/bookings/mine');
    setBookings(res.data);
    setLoading(false);
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 8000);
    return () => clearInterval(interval);
  }, []);

  const active = bookings.filter((b) => !['delivered', 'cancelled'].includes(b.status));
  const past = bookings.filter((b) => ['delivered', 'cancelled'].includes(b.status));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink-950">Your moves</h1>
        <Link
          to="/app/new"
          className="rounded-full bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700"
        >
          + Book a move
        </Link>
      </div>

      {loading && <Spinner />}

      {!loading && bookings.length === 0 && (
        <div className="mt-8 rounded-xl border border-dashed border-ink-200 p-10 text-center">
          <p className="text-ink-500">You haven't booked a move yet.</p>
          <Link to="/app/new" className="mt-3 inline-block font-semibold text-brand-700 hover:underline">
            Book your first move →
          </Link>
        </div>
      )}

      {active.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-400">Active</h2>
          <div className="space-y-3">
            {active.map((b) => (
              <BookingRow key={b.id} b={b} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-400">Past</h2>
          <div className="space-y-3">
            {past.map((b) => (
              <BookingRow key={b.id} b={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function BookingRow({ b }) {
  return (
    <Link
      to={`/bookings/${b.id}`}
      className="flex flex-col justify-between gap-2 rounded-xl border border-ink-100 p-4 transition hover:border-brand-300 hover:shadow-sm sm:flex-row sm:items-center"
    >
      <div>
        <div className="font-semibold text-ink-900">
          {b.pickup_address} <span className="text-ink-300">→</span> {b.dropoff_address}
        </div>
        <div className="mt-1 text-xs text-ink-400">
          {b.distance_km} km &middot; £{b.price.toFixed(2)} &middot;{' '}
          {b.driver_name ? `Driver: ${b.driver_name}` : 'No driver yet'}
        </div>
      </div>
      <StatusBadge status={b.status} />
    </Link>
  );
}
