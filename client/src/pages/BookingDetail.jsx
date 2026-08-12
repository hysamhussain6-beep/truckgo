import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';
import { getSocket } from '../socket';
import { useAuth } from '../context/AuthContext';
import StatusBadge, { STATUS_LABELS } from '../components/StatusBadge';
import LiveMap from '../components/LiveMap';
import ChatBox from '../components/ChatBox';

const TIMELINE = ['requested', 'accepted', 'en_route_pickup', 'picked_up', 'en_route_dropoff', 'delivered'];

const NEXT_ACTION_LABEL = {
  accepted: 'Start driving to pickup',
  en_route_pickup: 'Mark items picked up',
  picked_up: 'Start driving to drop-off',
  en_route_dropoff: 'Mark delivered',
};

export default function BookingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [driverPos, setDriverPos] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [ratingSent, setRatingSent] = useState(false);

  const load = useCallback(async () => {
    const res = await api.get(`/bookings/${id}`);
    setBooking(res.data);
    if (res.data.driver_lat && res.data.driver_lng) {
      setDriverPos({ lat: res.data.driver_lat, lng: res.data.driver_lng });
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const socket = getSocket();
    socket.emit('join_booking', Number(id));

    function onUpdate(b) {
      if (String(b.id) === String(id)) setBooking(b);
    }
    function onLocation(loc) {
      if (String(loc.bookingId) === String(id)) setDriverPos({ lat: loc.lat, lng: loc.lng });
    }
    socket.on('booking_update', onUpdate);
    socket.on('driver_location', onLocation);
    return () => {
      socket.off('booking_update', onUpdate);
      socket.off('driver_location', onLocation);
    };
  }, [id]);

  async function advance() {
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/bookings/${id}/advance`);
      setBooking(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update status');
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/bookings/${id}/cancel`);
      setBooking(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not cancel');
    } finally {
      setBusy(false);
    }
  }

  async function submitRating() {
    setBusy(true);
    try {
      await api.post(`/bookings/${id}/rate`, { rating });
      setRatingSent(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit rating');
    } finally {
      setBusy(false);
    }
  }

  if (!booking) return <div className="p-10 text-center text-ink-400">Loading…</div>;

  const isCustomer = user.role === 'customer' && booking.customer_id === user.id;
  const isDriver = user.role === 'driver' && booking.driver_id === user.id;
  const canCancel = isCustomer || isDriver;
  const finished = ['delivered', 'cancelled'].includes(booking.status);
  const currentStep = TIMELINE.indexOf(booking.status);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link to={isDriver ? '/driver' : '/app'} className="text-sm text-ink-400 hover:text-ink-700">
        ← Back
      </Link>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-ink-950">
          {booking.pickup_address} <span className="text-ink-300">→</span> {booking.dropoff_address}
        </h1>
        <StatusBadge status={booking.status} />
      </div>

      {booking.status !== 'cancelled' && (
        <div className="mt-4 flex items-center gap-1 overflow-x-auto text-xs">
          {TIMELINE.map((s, i) => (
            <div key={s} className="flex items-center gap-1">
              <span
                className={`whitespace-nowrap rounded-full px-2.5 py-1 ${
                  i <= currentStep ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-400'
                }`}
              >
                {STATUS_LABELS[s]}
              </span>
              {i < TIMELINE.length - 1 && <span className="text-ink-300">—</span>}
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <LiveMap
            pickup={{ lat: booking.pickup_lat, lng: booking.pickup_lng }}
            dropoff={{ lat: booking.dropoff_lat, lng: booking.dropoff_lng }}
            driverPos={driverPos}
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Distance" value={`${booking.distance_km} km`} />
            <Stat label="Price" value={`£${booking.price.toFixed(2)}`} />
            <Stat label="Truck" value={booking.truck_type} />
            <Stat label="Requested" value={new Date(booking.created_at).toLocaleDateString()} />
          </div>

          {booking.notes && (
            <div className="rounded-xl border border-ink-100 p-4 text-sm text-ink-600">
              <span className="font-semibold text-ink-800">Notes: </span>
              {booking.notes}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <ContactCard title="Customer" name={booking.customer_name} phone={booking.customer_phone} />
            {booking.driver_name && (
              <ContactCard
                title="Driver"
                name={booking.driver_name}
                phone={booking.driver_phone}
                extra={`${booking.driver_plate || ''} ${
                  booking.driver_rating ? `· ⭐ ${booking.driver_rating}` : ''
                }`}
              />
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex flex-wrap gap-3">
            {isDriver && NEXT_ACTION_LABEL[booking.status] && (
              <button
                onClick={advance}
                disabled={busy}
                className="rounded-full bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {NEXT_ACTION_LABEL[booking.status]}
              </button>
            )}
            {canCancel && !finished && (
              <button
                onClick={cancel}
                disabled={busy}
                className="rounded-full border border-red-200 px-5 py-2.5 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Cancel booking
              </button>
            )}
          </div>

          {isCustomer && booking.status === 'delivered' && !ratingSent && (
            <div className="rounded-xl border border-ink-100 p-4">
              <p className="mb-2 text-sm font-semibold text-ink-800">Rate your driver</p>
              <div className="flex items-center gap-3">
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="rounded-lg border border-ink-200 px-3 py-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {'⭐'.repeat(n)}
                    </option>
                  ))}
                </select>
                <button
                  onClick={submitRating}
                  disabled={busy}
                  className="rounded-full bg-ink-950 px-4 py-2 text-sm font-semibold text-white hover:bg-ink-800"
                >
                  Submit rating
                </button>
              </div>
            </div>
          )}
          {ratingSent && <p className="text-sm text-brand-700">Thanks for rating your driver! ⭐</p>}
        </div>

        <div>
          <ChatBox bookingId={Number(id)} disabled={!booking.driver_id || finished} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-ink-100 p-3">
      <div className="text-[10px] uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-0.5 text-sm font-semibold capitalize text-ink-900">{value}</div>
    </div>
  );
}

function ContactCard({ title, name, phone, extra }) {
  return (
    <div className="rounded-xl border border-ink-100 p-3 text-sm">
      <div className="text-[10px] uppercase tracking-wide text-ink-400">{title}</div>
      <div className="font-semibold text-ink-900">{name}</div>
      <div className="text-ink-500">{phone}</div>
      {extra && <div className="text-xs text-ink-400">{extra}</div>}
    </div>
  );
}
