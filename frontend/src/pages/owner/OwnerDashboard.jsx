import { Link } from "react-router";
import {
  ArrowRight,
  ArrowUp,
  CalendarDays,
  EllipsisVertical,
  Store,
  Wallet,
} from "lucide-react";
import Photo from "../../components/Photo";
import StatusPill from "../../components/StatusPill";
import Topbar from "../../components/Topbar";
import { formatRs } from "../../lib/format";

const todaysBookings = [
  { photo: "turf-1", name: "Futsal Arena", time: "10:00 AM – 11:00 AM", status: "confirmed" },
  { photo: "turf-2", name: "Futsal Arena", time: "6:00 PM – 7:00 PM", status: "pending" },
];

const quickLinks = [
  { to: "/owner/venues", label: "Manage Venues", icon: Store },
  { to: "/owner/bookings", label: "View All Bookings", icon: CalendarDays },
  { to: "/owner/earnings", label: "Check Earnings", icon: Wallet },
];

function StatCard({ icon: Icon, label, value, note, up }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-brand-100/60 p-5 dark:bg-brand-900/60">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-200/70 text-brand-700 dark:bg-brand-800 dark:text-brand-200">
        <Icon size={26} aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm text-ink-soft">{label}</p>
        <p className="text-3xl font-semibold leading-tight">{value}</p>
        <p
          className={`mt-0.5 flex items-center gap-1 text-xs ${
            up ? "font-semibold text-brand-600 dark:text-brand-300" : "text-ink-soft"
          }`}
        >
          {up && <ArrowUp size={12} aria-hidden="true" />}
          {note}
        </p>
      </div>
    </div>
  );
}

function OwnerDashboard() {
  return (
    <>
      {/* Sample text. It will come from the logged-in user later. */}
      <Topbar
        greeting="Welcome back, Futsal Owner! 👋"
        subtitle="Here's what's happening with your venues today."
      />

      <div className="space-y-6 pb-10">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={CalendarDays} label="Today's Bookings" value="2" note="+1 vs yesterday" />
          <StatCard icon={Wallet} label="Today's Earnings" value={formatRs(3000)} note="12%" up />
          <StatCard icon={Store} label="Your Venues" value="1" note="Active" />
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg">Today's Bookings</h2>
                <Link
                  to="/owner/bookings"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-300"
                >
                  View All <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>

              <ul className="mt-4 divide-y divide-line">
                {todaysBookings.map((item) => (
                  <li key={item.time} className="flex items-center gap-4 py-3">
                    <Photo name={item.photo} className="h-14 w-20 shrink-0 rounded-lg" />
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-ink-soft">{item.time}</p>
                    </div>
                    <StatusPill status={item.status} />
                    <button
                      type="button"
                      aria-label="More actions"
                      className="grid h-8 w-8 place-items-center rounded-full text-ink-soft transition hover:bg-brand-100 dark:hover:bg-brand-900"
                    >
                      <EllipsisVertical size={18} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card p-5">
              <h2 className="text-lg">Quick Links</h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {quickLinks.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={label}
                    to={to}
                    className="flex flex-col items-center gap-2 rounded-xl border border-line p-4 text-center text-xs font-medium transition hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900"
                  >
                    <Icon
                      size={24}
                      aria-hidden="true"
                      className="text-brand-600 dark:text-brand-300"
                    />
                    {label}
                  </Link>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <section className="card p-5">
              <h2 className="text-lg">Recent Booking</h2>
              <div className="mt-4 flex gap-4">
                <Photo name="turf-3" className="h-24 w-28 shrink-0 rounded-xl" />
                <div>
                  <p className="font-semibold">PlayZone Futsal</p>
                  <p className="mt-1 text-sm text-ink-soft">Nov 20, 2025</p>
                  <p className="text-sm text-ink-soft">7:00 PM – 8:00 PM</p>
                  <div className="mt-2">
                    <StatusPill status="confirmed" />
                  </div>
                </div>
              </div>
            </section>

            <section className="relative isolate overflow-hidden rounded-2xl bg-brand-800 p-6 text-white">
              <Photo name="hero" className="absolute inset-y-0 right-0 h-full w-3/5" />
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, #1b4a2c 0%, #1b4a2c 40%, rgba(27,74,44,0.6) 65%, rgba(27,74,44,0) 100%)",
                }}
              />
              <div className="relative max-w-[60%]">
                <h2 className="text-xl font-semibold leading-snug">
                  Grow Your Business with KhelMandal
                </h2>
                <Link to="/owner/venues" className="btn btn-volt mt-4">
                  Manage Venues <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>
        </div>

        <p className="text-center text-xs text-ink-soft">
          Sample data for the design preview.
        </p>
      </div>
    </>
  );
}

export default OwnerDashboard;