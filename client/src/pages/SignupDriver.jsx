import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Field } from './SignupCustomer';

export default function SignupDriver() {
  const [truckTypes, setTruckTypes] = useState({});
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    truck_type: '',
    truck_make: '',
    plate_number: '',
    capacity_kg: '',
    license_number: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/drivers/truck-types').then((res) => {
      setTruckTypes(res.data);
      const first = Object.keys(res.data)[0];
      if (first) setForm((f) => ({ ...f, truck_type: first }));
    });
  }, []);

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form, capacity_kg: form.capacity_kg ? Number(form.capacity_kg) : undefined };
      const res = await api.post('/auth/register-driver', payload);
      loginWithToken(res.data.token, res.data.user, res.data.driverProfile);
      navigate('/driver');
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-ink-950">Register your truck</h1>
      <p className="mt-1 text-sm text-ink-500">
        Sign up yourself — no dispatcher needed. Your profile is reviewed and approved before you start receiving
        jobs.
      </p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" value={form.name} onChange={update('name')} required />
          <Field label="Email" type="email" value={form.email} onChange={update('email')} required />
          <Field label="Phone" value={form.phone} onChange={update('phone')} placeholder="+44 7700 900000" />
          <Field label="Password" type="password" value={form.password} onChange={update('password')} required />
        </div>

        <hr className="border-ink-100" />
        <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-400">Truck details</h2>

        <div>
          <label className="mb-1 block text-sm font-semibold text-ink-700">Truck type</label>
          <select
            value={form.truck_type}
            onChange={update('truck_type')}
            required
            className="w-full rounded-lg border border-ink-200 px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            {Object.entries(truckTypes).map(([key, t]) => (
              <option key={key} value={key}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Truck make/model" value={form.truck_make} onChange={update('truck_make')} placeholder="Ford Transit" />
          <Field label="Plate number" value={form.plate_number} onChange={update('plate_number')} required />
          <Field
            label="Capacity (kg)"
            type="number"
            value={form.capacity_kg}
            onChange={update('capacity_kg')}
            placeholder="1000"
          />
          <Field label="License number" value={form.license_number} onChange={update('license_number')} />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={loading}
          className="w-full rounded-full bg-ink-950 py-2.5 font-semibold text-white hover:bg-ink-800 disabled:opacity-60"
        >
          {loading ? 'Submitting…' : 'Register as a driver'}
        </button>
      </form>
      <p className="mt-4 text-sm text-ink-500">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
