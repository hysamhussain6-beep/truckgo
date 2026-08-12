import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'chris@truckgo.demo', password: 'customer123' },
  { label: 'Driver (approved)', email: 'dave@truckgo.demo', password: 'driver123' },
  { label: 'Driver (pending)', email: 'sam@truckgo.demo', password: 'driver123' },
  { label: 'Admin', email: 'admin@truckgo.demo', password: 'admin123' },
];

const ROLE_HOME = { customer: '/app', driver: '/driver', admin: '/admin' };

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      loginWithToken(res.data.token, res.data.user, res.data.driverProfile);
      navigate(ROLE_HOME[res.data.user.role] || '/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-ink-950">Log in</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-ink-200 px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-ink-200 px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={loading}
          className="w-full rounded-full bg-ink-950 py-2.5 font-semibold text-white hover:bg-ink-800 disabled:opacity-60"
        >
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="mt-4 text-sm text-ink-500">
        No account?{' '}
        <Link to="/signup" className="font-semibold text-brand-700 hover:underline">
          Sign up as a customer
        </Link>{' '}
        or{' '}
        <Link to="/drive" className="font-semibold text-brand-700 hover:underline">
          register your truck
        </Link>
        .
      </p>

      {import.meta.env.DEV && (
        <div className="mt-8 rounded-xl border border-dashed border-ink-200 p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Demo accounts</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => {
                  setEmail(d.email);
                  setPassword(d.password);
                }}
                className="rounded-lg bg-ink-50 px-3 py-2 text-left text-xs hover:bg-ink-100"
              >
                <div className="font-semibold text-ink-800">{d.label}</div>
                <div className="text-ink-400">{d.email}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
