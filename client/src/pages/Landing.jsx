import { Link } from 'react-router-dom';

const TRUCKS = [
  { emoji: '🚐', name: 'Mini Truck', desc: 'Up to 500kg — small moves, a few boxes or furniture pieces.' },
  { emoji: '🛻', name: 'Pickup Truck', desc: 'Up to 1,000kg — studio/1-bed moves, appliances.' },
  { emoji: '🚚', name: 'Box Truck', desc: 'Up to 3,000kg — full apartment or small office moves.' },
  { emoji: '🚛', name: 'Large Truck', desc: 'Up to 10,000kg — house moves, freight, bulk cargo.' },
];

const STEPS_CUSTOMER = [
  { title: 'Tell us the details', desc: 'Drop pickup and drop-off pins, pick a truck size, get an instant price.' },
  { title: 'Get matched with a driver', desc: 'A nearby verified driver accepts your job in moments.' },
  { title: 'Track it live', desc: 'Watch your driver move on the map and chat with them in real time.' },
];

const STEPS_DRIVER = [
  { title: 'Register your truck', desc: 'Sign up with your truck type, plate number and capacity — takes 2 minutes.' },
  { title: 'Get verified', desc: 'Our team reviews and approves your profile so customers can trust you.' },
  { title: 'Accept jobs & earn', desc: 'Pick up move requests near you and get paid for every job.' },
];

export default function Landing() {
  return (
    <div>
      <section className="bg-ink-950 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-24">
          <div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Move anything.
              <br />
              <span className="text-brand-400">Any truck, on demand.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-ink-200">
              TruckGo connects you with verified truck drivers nearby — book a move in minutes, track it live, and
              chat with your driver the whole way.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/signup"
                className="rounded-full bg-brand-500 px-6 py-3 font-semibold text-ink-950 transition hover:bg-brand-400"
              >
                Book a move
              </Link>
              <Link
                to="/drive"
                className="rounded-full border border-white/30 px-6 py-3 font-semibold text-white transition hover:bg-white/10"
              >
                Drive &amp; earn with your truck
              </Link>
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
            <div className="grid grid-cols-2 gap-4">
              {TRUCKS.map((t) => (
                <div key={t.name} className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
                  <div className="text-3xl">{t.emoji}</div>
                  <div className="mt-2 font-semibold">{t.name}</div>
                  <div className="mt-1 text-xs text-ink-300">{t.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold text-ink-950">Booking a move is simple</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {STEPS_CUSTOMER.map((s, i) => (
            <div key={s.title} className="rounded-xl border border-ink-100 p-5">
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                {i + 1}
              </div>
              <div className="font-semibold text-ink-900">{s.title}</div>
              <div className="mt-1 text-sm text-ink-500">{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-ink-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-ink-950">Own a truck? Start earning</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {STEPS_DRIVER.map((s, i) => (
              <div key={s.title} className="rounded-xl border border-ink-100 bg-white p-5">
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-ink-950 text-sm font-bold text-white">
                  {i + 1}
                </div>
                <div className="font-semibold text-ink-900">{s.title}</div>
                <div className="mt-1 text-sm text-ink-500">{s.desc}</div>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Link
              to="/drive"
              className="inline-block rounded-full bg-ink-950 px-6 py-3 font-semibold text-white hover:bg-ink-800"
            >
              Register your truck
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
