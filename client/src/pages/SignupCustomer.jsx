import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function SignupCustomer() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);
      loginWithToken(res.data.token, res.data.user, null);
      navigate('/app');
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-ink-950">Create your account</h1>
      <p className="mt-1 text-sm text-ink-500">Book trucks and drivers to move your stuff.</p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Field label="Full name" value={form.name} onChange={update('name')} required />
        <Field label="Email" type="email" value={form.email} onChange={update('email')} required />
        <Field label="Phone" value={form.phone} onChange={update('phone')} placeholder="+44 7700 900000" />
        <Field label="Password" type="password" value={form.password} onChange={update('password')} required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={loading}
          className="w-full rounded-full bg-brand-600 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {loading ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
      <p className="mt-4 text-sm text-ink-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

export function Field({ label, type = 'text', value, onChange, required, placeholder }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-semibold text-ink-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-lg border border-ink-200 px-3 py-2 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
      />
    </div>
  );
}
