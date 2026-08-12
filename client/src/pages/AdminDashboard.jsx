import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
  const [tab, setTab] = useState('pending');
  const [stats, setStats] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const loadAll = useCallback(async () => {
    const [s, d, u, b] = await Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/drivers'),
      api.get('/admin/users'),
      api.get('/admin/bookings'),
    ]);
    setStats(s.data);
    setDrivers(d.data);
    setUsers(u.data);
    setBookings(b.data);
  }, []);

  useEffect(() => {
    loadAll();
    const interval = setInterval(loadAll, 10000);
    return () => clearInterval(interval);
  }, [loadAll]);

  async function decide(userId, decision) {
    setBusyId(userId);
    try {
      await api.post(`/admin/drivers/${userId}/${decision}`);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  const pending = drivers.filter((d) => d.status === 'pending');

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-bold text-ink-950">Admin</h1>

      {stats && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Pending drivers" value={stats.pendingDrivers} highlight />
          <StatCard
            label="Total users"
            value={stats.users.reduce((sum, u) => sum + u.c, 0)}
          />
          <StatCard label="Total bookings" value={bookings.length} />
          <StatCard
            label="Delivered"
            value={stats.bookings.find((b) => b.status === 'delivered')?.c || 0}
          />
        </div>
      )}

      <div className="mt-6 flex gap-2 border-b border-ink-100">
        {[
          ['pending', `Pending drivers (${pending.length})`],
          ['drivers', `All drivers (${drivers.length})`],
          ['users', `Users (${users.length})`],
          ['bookings', `Bookings (${bookings.length})`],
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

      {tab === 'pending' && (
        <div className="mt-6 space-y-3">
          {pending.length === 0 && <p className="text-ink-400">No drivers awaiting approval.</p>}
          {pending.map((d) => (
            <div key={d.user_id} className="rounded-xl border border-ink-100 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-ink-900">
                    {d.name} <span className="text-ink-400">({d.email})</span>
                  </div>
                  <div className="mt-1 text-xs text-ink-400">
                    {d.truck_type} &middot; {d.truck_make} &middot; Plate {d.plate_number} &middot;{' '}
                    {d.capacity_kg ? `${d.capacity_kg}kg` : ''} &middot; License {d.license_number || 'n/a'}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={busyId === d.user_id}
                    onClick={() => decide(d.user_id, 'approve')}
                    className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    disabled={busyId === d.user_id}
                    onClick={() => decide(d.user_id, 'reject')}
                    className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'drivers' && (
        <Table
          className="mt-6"
          columns={['Name', 'Email', 'Truck', 'Plate', 'Status', 'Rating']}
          rows={drivers.map((d) => [
            d.name,
            d.email,
            d.truck_type,
            d.plate_number,
            <StatusPill key="s" status={d.status} />,
            d.rating_count ? `⭐ ${d.rating_avg} (${d.rating_count})` : '—',
          ])}
        />
      )}

      {tab === 'users' && (
        <Table
          className="mt-6"
          columns={['Name', 'Email', 'Phone', 'Role', 'Joined']}
          rows={users.map((u) => [
            u.name,
            u.email,
            u.phone || '—',
            u.role,
            new Date(u.created_at).toLocaleDateString(),
          ])}
        />
      )}

      {tab === 'bookings' && (
        <div className="mt-6 space-y-3">
          {bookings.map((b) => (
            <Link
              key={b.id}
              to={`/bookings/${b.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 p-4 hover:border-brand-300"
            >
              <div>
                <div className="font-semibold text-ink-900">
                  {b.pickup_address} <span className="text-ink-300">→</span> {b.dropoff_address}
                </div>
                <div className="mt-1 text-xs text-ink-400">
                  Customer: {b.customer_name} &middot; Driver: {b.driver_name || 'unassigned'} &middot; £
                  {b.price.toFixed(2)}
                </div>
              </div>
              <StatusBadge status={b.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, highlight }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? 'border-brand-300 bg-brand-50' : 'border-ink-100'}`}>
      <div className="text-[10px] uppercase tracking-wide text-ink-400">{label}</div>
      <div className="mt-1 text-2xl font-extrabold text-ink-950">{value}</div>
    </div>
  );
}

function StatusPill({ status }) {
  const map = { approved: 'bg-brand-100 text-brand-800', pending: 'bg-amber-100 text-amber-800', rejected: 'bg-red-100 text-red-800' };
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${map[status]}`}>{status}</span>;
}

function Table({ columns, rows, className = '' }) {
  return (
    <div className={className}>
      <p className="mb-2 text-xs text-ink-400 sm:hidden">Swipe left to see more →</p>
      <div className="-mx-4 overflow-x-auto sm:mx-0 sm:rounded-xl sm:border sm:border-ink-100">
        <table className="w-full min-w-[560px] text-left text-sm sm:min-w-0">
          <thead className="bg-ink-50 text-xs uppercase tracking-wide text-ink-400">
            <tr>
              {columns.map((c) => (
                <th key={c} className="px-4 py-2 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-ink-100">
                {r.map((cell, j) => (
                  <td key={j} className="px-4 py-2">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
