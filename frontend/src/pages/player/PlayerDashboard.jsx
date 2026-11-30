import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CalendarDays,
  CircleHelp,
  MapPin,
  Search,
  User,
  Zap,
} from "lucide-react";
import Photo from "../../components/Photo";
import StatusPill from "../../components/StatusPill";
import Topbar from "../../components/Topbar";
import ChooseMethodModal from "../../components/ChooseMethodModal";
import { useAuth } from "../../context/AuthContext";
import { useNotify } from "../../context/NotificationContext";
import { fetchUpcomingBookings, startPayment } from "../../lib/bookingApi";
import { goToGateway } from "../../lib/gateway";
import { rememberPendingPayment } from "../../lib/pendingPayment";
import { photo } from "../../lib/photos";
import { formatRs } from "../../lib/format";
import { to12h, venueAddress, samplePhotoName } from "../../lib/venueFields";
import { weekdayShort, dayOfMonth, monthShort } from "../../lib/dates";

const quickActions = [
  { to: "/player/turfs", label: "Find Turfs", icon: Search },
  { to: "/player/bookings", label: "My Bookings", icon: CalendarDays },
  { to: "/player/profile", label: "Profile", icon: User },
  { to: "/player/settings", label: "Help", icon: CircleHelp },
];

// Seconds left until a time, updated every second
function useSecondsLeft(iso) {
  const calc = () => (iso ? Math.max(0, Math.floor((new Date(iso) - Date.now()) / 1000)) : 0);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    if (!iso) return undefined;
    setLeft(calc());
    const t = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso]);
  return left;
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function PlayerDashboard() {
  const { user } = useAuth();
  const notify = useNotify();
  const firstName = (user?.name || "").trim().split(/\s+/)[0];

  const [state, setState] = useState({ loading: true, bookings: [], error: "" });
  const [payFor, setPayFor] = useState(null); // the reserved booking being paid
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState("");
  const working = useRef(false);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const { data } = await fetchUpcomingBookings();
      setState({ loading: false, bookings: data.bookings, error: "" });
    } catch (e) {
      setState({ loading: false, bookings: [], error: e.message });
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pay = async (method) => {
    if (working.current || !payFor) return;
    working.current = true;
    setPayBusy(true);
    setPayError("");
    try {
      const { data } = await startPayment(payFor._id, method);
      if (data.payment?.id) rememberPendingPayment(data.payment.id);
      goToGateway(data.redirect);
      // The page now leaves for the payment site
    } catch (e) {
      working.current = false;
      setPayBusy(false);
      if (e.status === 410) {
        setPayFor(null);
        notify({ type: "error", title: "Reservation ended", message: "The reserved time ran out. Please book the time again." });
        load();
      } else {
        setPayError(e.message);
      }
    }
  };

  const { loading, bookings, error } = state;

  return (
    <>
      <Topbar greeting={firstName ? `Hello, ${firstName}! 👋` : "Hello! 👋"} subtitle="Ready to play?" />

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

        {/* Upcoming bookings: confirmed ones and reserved ones waiting for payment */}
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

          {loading ? (
            <div className="mt-4 space-y-4" aria-label="Loading bookings">
              <div className="h-40 animate-pulse rounded-2xl bg-line" />
            </div>
          ) : error ? (
            <div className="card mt-4 space-y-3 p-6 text-center">
              <p role="alert" className="text-sm text-red-600">{error}</p>
              <button type="button" className="btn btn-outline btn-square" onClick={load}>Try again</button>
            </div>
          ) : bookings.length === 0 ? (
            <div className="card mt-4 p-8 text-center">
              <p className="font-semibold">No upcoming bookings</p>
              <p className="mt-1 text-sm text-ink-soft">
                Your confirmed and reserved bookings will show here.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {bookings.map((b) => (
                <UpcomingCard
                  key={b._id}
                  booking={b}
                  onPay={() => { setPayError(""); setPayFor(b); }}
                  onExpired={load}
                />
              ))}
            </div>
          )}
        </section>

        {/* Quick actions */}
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
      </div>

      {payFor && (
        <ChooseMethodModal
          title="Complete your payment"
          subtitle={`Pay ${formatRs(payFor.price)} to confirm this booking.`}
          currentMethod={payFor.paymentMethod}
          busy={payBusy}
          error={payError}
          onClose={() => setPayFor(null)}
          onPay={pay}
        />
      )}
    </>
  );
}

function UpcomingCard({ booking: b, onPay, onExpired }) {
  const reserved = b.status === "pending_payment";
  const left = useSecondsLeft(reserved ? b.holdExpiresAt : null);

  // When the reserved time runs out, the booking is no longer upcoming
  useEffect(() => {
    if (reserved && left === 0) onExpired();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reserved, left]);

  const address = venueAddress(b.venue);
  return (
    <article className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <img
        src={photo(samplePhotoName(b.venue?._id ?? b._id))}
        alt={b.venue?.name ?? "Turf"}
        className="h-32 w-full shrink-0 rounded-xl object-cover sm:w-44"
      />
      <div className="flex-1">
        <h3 className="text-lg">{b.venue?.name ?? "Turf"}</h3>
        {address && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
            <MapPin size={15} aria-hidden="true" /> {address}
          </p>
        )}
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
          <CalendarDays size={15} aria-hidden="true" /> {weekdayShort(b.date)}, {dayOfMonth(b.date)} {monthShort(b.date)} •{" "}
          {to12h(b.startTime)} – {to12h(b.endTime)}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {reserved ? (
            <>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Reserved · payment pending</span>
              <span className="text-xs text-ink-soft">Pay within <span className="font-semibold">{mmss(left)}</span></span>
            </>
          ) : (
            <>
              <StatusPill status="confirmed" />
              {b.paymentMethod === "cash" && !b.payment && (
                <span className="text-xs text-ink-soft">Pay at the turf</span>
              )}
            </>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:self-stretch sm:border-l sm:border-line sm:pl-6">
        <p className="text-xl font-semibold">{formatRs(b.price)}</p>
        {reserved ? (
          <button type="button" className="btn btn-primary btn-square" onClick={onPay}>
            Complete payment
          </button>
        ) : (
          <Link to="/player/bookings" className="btn btn-outline btn-square">
            View Details
          </Link>
        )}
      </div>
    </article>
  );
}

export default PlayerDashboard;