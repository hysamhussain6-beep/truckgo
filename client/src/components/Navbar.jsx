import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const roleHome = { customer: '/app', driver: '/driver', admin: '/admin' };

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-950 text-brand-400">🚚</span>
          TruckGo
        </Link>

        <nav className="flex items-center gap-4 text-sm font-medium">
          {!user && (
            <>
              <Link to="/login" className="text-ink-600 hover:text-ink-950">
                Log in
              </Link>
              <Link to="/signup" className="text-ink-600 hover:text-ink-950">
                Move stuff
              </Link>
              <Link
                to="/drive"
                className="rounded-full bg-ink-950 px-4 py-2 text-white transition hover:bg-ink-800"
              >
                Drive &amp; earn
              </Link>
            </>
          )}
          {user && (
            <>
              <Link to={roleHome[user.role] || '/'} className="text-ink-600 hover:text-ink-950">
                Dashboard
              </Link>
              <span className="hidden text-ink-400 sm:inline">|</span>
              <span className="hidden text-ink-500 sm:inline">
                Hi, {user.name.split(' ')[0]} <span className="text-ink-300">({user.role})</span>
              </span>
              <button
                onClick={handleLogout}
                className="rounded-full border border-ink-200 px-4 py-1.5 text-ink-700 transition hover:border-ink-400"
              >
                Log out
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
