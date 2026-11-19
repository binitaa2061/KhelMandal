import { Link } from "react-router";
import {
  ArrowRight,
  CalendarDays,
  CircleHelp,
  MapPin,
  Search,
  Star,
  Trophy,
  User,
} from "lucide-react";
import PitchLines from "../components/PitchLines";
import StatusPill from "../components/StatusPill";

const quickActions = [
  { to: "/venues", label: "Find Turfs", icon: Search },
  { to: "/bookings", label: "My Bookings", icon: CalendarDays },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Help", icon: CircleHelp },
];

const stats = [
  { label: "Total Bookings", value: "3", icon: CalendarDays },
  { label: "Completed", value: "2", icon: Trophy },
  { label: "Your Rating", value: "4.8", icon: Star },
];

function Dashboard() {
  return (
    <div className="mx-auto max-w-5xl">
      <section className="relative overflow-hidden rounded-2xl bg-brand-800 p-6 text-white sm:p-10">
        <PitchLines className="text-white/10" />
        <div className="relative max-w-md">
          <h2 className="text-3xl sm:text-4xl">Book Your Next Game</h2>
          <p className="mt-2 text-brand-100">Play • Connect • Enjoy</p>
          <Link to="/venues" className="btn btn-volt mt-6">
            Explore Turfs <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg">
            <CalendarDays
              size={20}
              aria-hidden="true"
              className="text-brand-600 dark:text-brand-300"
            />
            Upcoming Bookings
          </h2>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-300"
          >
            View all <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <article className="card mt-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
          <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl bg-brand-700 sm:w-44">
            <PitchLines className="text-white/25" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg">Futsal Arena</h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
              <MapPin size={15} aria-hidden="true" /> Kathmandu
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
              <CalendarDays size={15} aria-hidden="true" /> Sat, 22 Nov •
              6:00 PM – 7:00 PM
            </p>
            <div className="mt-2">
              <StatusPill status="confirmed" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:border-l sm:border-line sm:pl-6">
            <p className="font-display text-xl font-semibold">Rs. 1,500</p>
            <button type="button" className="btn btn-outline">
              View Details
            </button>
          </div>
        </article>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-lg">Quick Actions</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {quickActions.map(({ to, label, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                className="flex flex-col items-center gap-2 rounded-xl border border-line p-3 text-center text-xs font-medium transition hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                  <Icon size={20} aria-hidden="true" />
                </span>
                {label}
              </Link>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-lg">Your Stats</h2>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {stats.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-1 rounded-xl border border-line p-3 text-center"
              >
                <Icon
                  size={18}
                  aria-hidden="true"
                  className="text-brand-600 dark:text-brand-300"
                />
                <p className="font-display text-xl font-semibold">{value}</p>
                <p className="text-xs text-ink-soft">{label}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <p className="mt-8 text-center text-xs text-ink-soft">
        Sample data for the design preview.
      </p>
    </div>
  );
}

export default Dashboard;