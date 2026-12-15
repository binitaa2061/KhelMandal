import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, CalendarDays, Clock, Store, Wallet } from "lucide-react";
import Topbar from "../../components/Topbar";
import { useAuth } from "../../context/AuthContext";
import { fetchOwnerSummary } from "../../lib/ownerApi";
import { formatRs } from "../../lib/format";
import { to12h } from "../../lib/venueFields";

const quickLinks = [
  { to: "/owner/venues", label: "Manage Venues", icon: Store },
  { to: "/owner/bookings", label: "View All Bookings", icon: CalendarDays },
  { to: "/owner/earnings", label: "Check Earnings", icon: Wallet },
];

const PHASE = {
  upcoming: { label: "Upcoming", cls: "bg-amber-100 text-amber-800" },
  ongoing: { label: "Playing now", cls: "bg-emerald-100 text-emerald-800" },
  finished: { label: "Finished", cls: "bg-(--line) text-ink-soft" },
};

// What each venue status means for the owner
const VENUE_STATUS = {
  approved: "Live",
  pending: "Waiting for approval",
  rejected: "Rejected",
  closed: "Closed",
};
const statusLabel = (s) => VENUE_STATUS[s] ?? s;

function StatCard({ icon: Icon, label, value, note }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-brand-100/60 p-5 dark:bg-brand-900/60">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-200/70 text-brand-700 dark:bg-brand-800 dark:text-brand-200">
        <Icon size={26} aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm text-ink-soft">{label}</p>
        <p className="text-3xl font-semibold leading-tight">{value}</p>
        <p className="mt-0.5 text-xs text-ink-soft">{note}</p>
      </div>
    </div>
  );
}

function OwnerDashboard() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, data: null, error: "" });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const { data } = await fetchOwnerSummary();
      setState({ loading: false, data, error: "" });
    } catch (e) {
      setState({ loading: false, data: null, error: e.message });
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const { loading, data, error } = state;
  const firstName = (user?.name || "").trim().split(/\s+/)[0] || "there";
  const today = data?.today ?? [];
  const stillToPlay = today.filter((b) => b.phase !== "finished").length;
  const statuses = Object.entries(data?.venueStatus ?? {});

  return (
    <>
      <Topbar
        greeting={`Welcome back, ${firstName}! 👋`}
        subtitle="Here's what's happening with your venues today."
      />

      <div className="space-y-6 pb-10">
        {error ? (
          <div className="card space-y-3 p-6 text-center">
            <p role="alert" className="text-sm text-red-600">{error}</p>
            <button type="button" className="btn btn-primary" onClick={load}>Try again</button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {loading ? (
              [0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-(--line)" />)
            ) : (
              <>
                <StatCard icon={CalendarDays} label="Today's Bookings" value={data.todayCount}
                  note={data.todayCount === 0 ? "No games today" : `${stillToPlay} still to play`} />
                <StatCard icon={Clock} label="Upcoming Games" value={data.upcomingCount} note="Confirmed, not started yet" />
                <StatCard icon={Store} label="Your Venues" value={data.venueCount}
                  note={statuses.length ? statuses.map(([s, n]) => `${n} ${statusLabel(s).toLowerCase()}`).join(" · ") : "No venues yet"} />
              </>
            )}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg">Today's Bookings</h2>
                <Link to="/owner/bookings" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-300">
                  View All <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>

              {loading ? (
                <div className="mt-4 space-y-3">
                  {[0, 1].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-(--line)" />)}
                </div>
              ) : today.length === 0 ? (
                <p className="mt-4 rounded-xl bg-(--line) px-4 py-6 text-center text-sm text-ink-soft">
                  No games booked for today.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-line">
                  {today.map((b) => {
                    const phase = PHASE[b.phase] ?? PHASE.upcoming;
                    return (
                      <li key={b._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{b.venue?.name ?? "Venue"}</p>
                          <p className="text-sm text-ink-soft">{to12h(b.startTime)} – {to12h(b.endTime)}</p>
                          <p className="text-sm text-ink-soft">
                            {b.contactName} · {b.contactPhone}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 text-right">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${phase.cls}`}>{phase.label}</span>
                          <span className="text-sm font-semibold">{formatRs(b.price)}</span>
                          <span className="text-xs text-ink-soft">
                            {b.paymentMethod === "cash" ? (b.cashPaid ? "Paid at turf" : "Pay at turf") : "Paid online"}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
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
                    <Icon size={24} aria-hidden="true" className="text-brand-600 dark:text-brand-300" />
                    {label}
                  </Link>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <section className="card p-5">
              <h2 className="text-lg">Your Venues</h2>
              {loading ? (
                <div className="mt-4 h-16 animate-pulse rounded-xl bg-(--line)" />
              ) : statuses.length === 0 ? (
                <p className="mt-4 text-sm text-ink-soft">You have not added a venue yet.</p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {statuses.map(([s, n]) => (
                    <li key={s} className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-sm">
                      <span>{statusLabel(s)}</span>
                      <span className="font-semibold">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
              {!loading && statuses.some(([s]) => s === "pending") && (
                <p className="mt-3 text-xs text-ink-soft">
                  Venues waiting for approval are not shown to players until an admin approves them.
                </p>
              )}
            </section>

            <section className="relative isolate overflow-hidden rounded-2xl bg-brand-800 p-6 text-white">
              <div className="relative">
                <h2 className="text-xl font-semibold leading-snug">Grow Your Business with KhelMandal</h2>
                <Link to="/owner/venues" className="btn btn-volt mt-4">
                  Manage Venues <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}

export default OwnerDashboard;