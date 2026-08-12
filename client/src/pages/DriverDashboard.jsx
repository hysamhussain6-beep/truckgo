import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { getSocket } from '../socket';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function DriverDashboard() {
  const { driverProfile, setDriverProfile, refreshMe } = useAuth();
  const [tab, setTab] = useState('available');
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();

  const loadAvailable = useCallback(async () => {
    try {
      const res = await api.get('/drivers/jobs/available');
      setAvailable(res.data);
    } catch {
      setAvailable([]);
    }
  }, []);

  const loadMine = useCallback(async () => {
    const res = await api.get('/drivers/jobs/mine');
    setMine(res.data);
  }, []);

  useEffect(() => {
    refreshMe();
  }, []);

  useEffect(() => {
    if (driverProfile?.status !== 'approved') {
      setLoading(false);
      return;
    }
    Promise.all([loadAvailable(), loadMine()]).finally(() => setLoading(false));

    const socket = getSocket();
    function onNewJob(job) {
      setAvailable((prev) => [job, ...prev]);
    }
    function onJobTaken({ id }) {
      setAvailable((prev) => prev.filter((j) => j.id !== id));
    }
    socket.on('new_job', onNewJob);
    socket.on('job_taken', onJobTaken);
    const interval = setInterval(() => {
      loadAvailable();
      loadMine();
    }, 10000);
    return () => {
      socket.off('new_job', onNewJob);
      socket.off('job_taken', onJobTaken);
      clearInterval(interval);
    };
  }, [driverProfile?.status, loadAvailable, loadMine]);

  async function toggleAvailable() {
    const res = await api.patch('/drivers/me', { available: !driverProfile.available });
    setDriverProfile(res.data.driverProfile);
  }

  async function accept(jobId) {
    setBusyId(jobId);
    try {
      await api.post(`/bookings/${jobId}/accept`);
      navigate(`/bookings/${jobId}`);
    } catch (err) {
      alert(err.response?.data?.error || 'Could not accept job — it may have just been taken.');
      loadAvailable();
    } finally {
      setBusyId(null);
    }
  }

  if (!driverProfile) return <div className="p-10 text-center text-ink-400">Loading…</div>;

  if (driverProfile.status === 'pending') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <div className="text-4xl">⏳</div>
        <h1 className="mt-3 text-xl font-bold text-ink-950">Your profile is under review</h1>
        <p className="mt-2 text-ink-500">
          Thanks for registering. Our team is verifying your truck details. You'll be able to accept jobs as soon
          as you're approved.
        </p>
        <p className="mt-4 text-xs text-ink-400">
          Truck: {driverProfile.truck_type} &middot; Plate: {driverProfile.plate_number}
        </p>
      </div>
    );
  }

  if (driverProfile.status === 'rejected') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <div className="text-4xl">🚫</div>
        <h1 className="mt-3 text-xl font-bold text-ink-950">Registration not approved</h1>
        <p className="mt-2 text-ink-500">Your truck registration wasn't approved. Contact support for details.</p>
      </div>
    );
  }

  const active = mine.filter((j) => !['delivered', 'cancelled'].includes(j.status));
  const past = mine.filter((j) => ['delivered', 'cancelled'].includes(j.status));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink-950">Driver dashboard</h1>
        <button
          onClick={toggleAvailable}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            driverProfile.available ? 'bg-brand-100 text-brand-800' : 'bg-ink-100 text-ink-500'
          }`}
        >
          {driverProfile.available ? '🟢 Available for jobs' : '⚪ Offline'}
        </button>
      </div>

      <div className="mt-6 flex gap-2 border-b border-ink-100">
        {[
          ['available', `Available jobs (${available.length})`],
          ['mine', `My jobs (${active.length})`],
          ['past', `History (${past.length})`],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${
              tab === key ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-400 hover:text-ink-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && <p className="mt-6 text-ink-400">Loading…</p>}

      {!loading && tab === 'available' && (
        <div className="mt-6 space-y-3">
          {available.length === 0 && <p className="text-ink-400">No open job requests right now. Check back soon.</p>}
          {available.map((j) => (
            <div key={j.id} className="rounded-xl border border-ink-100 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-ink-900">
                    {j.pickup_address} <span className="text-ink-300">→</span> {j.dropoff_address}
                  </div>
                  <div className="mt-1 text-xs text-ink-400">
                    {j.distance_km} km &middot; {j.truck_type} &middot; Customer: {j.customer_name}
                    {j.notes ? ` · "${j.notes}"` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-brand-700">£{j.price.toFixed(2)}</span>
                  <button
                    onClick={() => accept(j.id)}
                    disabled={busyId === j.id}
                    className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {busyId === j.id ? 'Accepting…' : 'Accept'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && tab === 'mine' && (
        <div className="mt-6 space-y-3">
          {active.length === 0 && <p className="text-ink-400">No active jobs. Accept one from the available tab.</p>}
          {active.map((j) => (
            <JobRow key={j.id} j={j} onClick={() => navigate(`/bookings/${j.id}`)} />
          ))}
        </div>
      )}

      {!loading && tab === 'past' && (
        <div className="mt-6 space-y-3">
          {past.length === 0 && <p className="text-ink-400">No completed jobs yet.</p>}
          {past.map((j) => (
            <JobRow key={j.id} j={j} onClick={() => navigate(`/bookings/${j.id}`)} />
          ))}
        </div>
      )}
    </div>
  );
}

function JobRow({ j, onClick }) {
  return (
    <div
      onClick={onClick}
      className="flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 p-4 hover:border-brand-300 hover:shadow-sm"
    >
      <div>
        <div className="font-semibold text-ink-900">
          {j.pickup_address} <span className="text-ink-300">→</span> {j.dropoff_address}
        </div>
        <div className="mt-1 text-xs text-ink-400">
          {j.distance_km} km &middot; £{j.price.toFixed(2)} &middot; Customer: {j.customer_name}
        </div>
      </div>
      <StatusBadge status={j.status} />
    </div>
  );
}
