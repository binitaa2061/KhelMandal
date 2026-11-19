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
  Zap,
} from "lucide-react";
import Photo from "../../components/Photo";
import StatusPill from "../../components/StatusPill";
import Topbar from "../../components/Topbar";
import { formatRs } from "../../lib/format";

const quickActions = [
  { to: "/player/turfs", label: "Find Turfs", icon: Search },
  { to: "/player/bookings", label: "My Bookings", icon: CalendarDays },
  { to: "/player/profile", label: "Profile", icon: User },
  { to: "/player/settings", label: "Help", icon: CircleHelp },
];

const stats = [
  { label: "Total Bookings", value: "3", icon: CalendarDays },
  { label: "Completed", value: "2", icon: Trophy },
  { label: "Your Rating", value: "4.8", icon: Star },
];

function PlayerDashboard() {
  return (
    <>
      {/* Sample name. It will come from the logged-in user later. */}
      <Topbar greeting="Hello, Biraj! 👋" subtitle="Ready to play?" />

      <div className="space-y-8 pb-10">
        {/* Hero banner */}
        <section className="relative isolate overflow-hidden rounded-2xl bg-brand-800 text-white">
          <Photo
            name="hero"
            className="absolute inset-y-0 right-0 h-full w-full sm:w-3/4"
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "linear-gradient(90deg, #1b4a2c 0%, #1b4a2c 38%, rgba(27,74,44,0.6) 62%, rgba(27,74,44,0) 100%)",
            }}
          />
          <Zap
            size={26}
            aria-hidden="true"
            className="absolute left-4 top-3 fill-volt-400 text-volt-400"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-6 left-28 h-28 w-4 bg-volt-400"
            style={{ transform: "skewX(-28deg)" }}
          />

          <div className="relative max-w-sm px-8 py-10 sm:px-12">
            <h2 className="text-4xl font-bold leading-tight">
              Book Your
              <br />
              Next Game
            </h2>
            <p className="mt-3 text-brand-100">Play • Connect • Enjoy</p>
            <Link to="/player/turfs" className="btn btn-volt mt-6">
              Explore Turfs <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Upcoming bookings */}
        <section>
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
              to="/player/bookings"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-300"
            >
              View All <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <article className="card mt-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            <Photo name="turf-1" className="h-32 w-full shrink-0 rounded-xl sm:w-44" />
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
            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:self-stretch sm:border-l sm:border-line sm:pl-6">
              <p className="text-xl font-semibold">{formatRs(1500)}</p>
              <button type="button" className="btn btn-outline btn-square">
                View Details
              </button>
            </div>
          </article>
        </section>

        {/* Quick actions and stats */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-lg">
              <Zap
                size={18}
                aria-hidden="true"
                className="text-brand-600 dark:text-brand-300"
              />
              Quick Actions
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {quickActions.map(({ to, label, icon: Icon }) => (
                <Link
                  key={label}
                  to={to}
                  className="flex flex-col items-center gap-2 rounded-xl border border-line p-3 text-center text-xs font-medium transition hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900"
                >
                  <Icon
                    size={22}
                    aria-hidden="true"
                    className="text-brand-600 dark:text-brand-300"
                  />
                  {label}
                </Link>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg">
                <Trophy
                  size={18}
                  aria-hidden="true"
                  className="text-brand-600 dark:text-brand-300"
                />
                Your Stats
              </h2>
              <Link
                to="/player/history"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-300"
              >
                View History <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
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
                  <p className="text-xl font-semibold">{value}</p>
                  <p className="text-xs text-ink-soft">{label}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <p className="text-center text-xs text-ink-soft">
          Sample data for the design preview.
        </p>
      </div>
    </>
  );
}

export default PlayerDashboard;