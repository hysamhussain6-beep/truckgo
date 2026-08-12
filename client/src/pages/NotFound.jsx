import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <div className="text-5xl">🧭</div>
      <h1 className="mt-4 text-2xl font-bold text-ink-950">Page not found</h1>
      <p className="mt-2 text-ink-500">
        The page you're looking for doesn't exist, or the link may be out of date.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-brand-600 px-6 py-2.5 font-semibold text-white hover:bg-brand-700"
      >
        Back to home
      </Link>
    </div>
  );
}
