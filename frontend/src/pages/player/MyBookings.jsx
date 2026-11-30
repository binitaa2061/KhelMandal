import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Receipt, ChevronDown } from "lucide-react";
import ReceiptCard from "../../components/ReceiptCard";
import ChooseMethodModal from "../../components/ChooseMethodModal";
import { useNotify } from "../../context/NotificationContext";
import { fetchMyBookings, startPayment } from "../../lib/bookingApi";
import { goToGateway } from "../../lib/gateway";
import { rememberPendingPayment } from "../../lib/pendingPayment";
import { printReceipt, METHOD_LABEL, PAYMENT_STATUS_LABEL } from "../../lib/receipt";
import { formatRs } from "../../lib/format";
import { to12h } from "../../lib/venueFields";
import { weekdayShort, dayOfMonth, monthShort } from "../../lib/dates";
import Topbar from "../../components/Topbar";

const TABS = [
  { id: "", label: "All" },
  { id: "confirmed", label: "Confirmed" },
  { id: "pending_payment", label: "Awaiting payment" },
  { id: "cancelled", label: "Cancelled" },
];

const BOOKING_BADGE = {
  confirmed: { label: "Confirmed", tone: "green" },
  pending_payment: { label: "Not confirmed yet", tone: "amber" },
  cancelled: { label: "Cancelled", tone: "red" },
  expired: { label: "Cancelled", tone: "red" }, // ran out of time = cancelled
};
const PAYMENT_TONE = { succeeded: "green", initiated: "amber", failed: "red", cancelled: "red", expired: "gray", superseded: "gray" };

const TONE_CLASS = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  gray: "bg-(--line) text-(--ink-soft)",
};

function Badge({ tone, children }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TONE_CLASS[tone]}`}>{children}</span>;
}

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

export default function MyBookings() {
  const notify = useNotify();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const [payFor, setPayFor] = useState(null); // the booking the player is paying for
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState("");
  const working = useRef(false);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const { data } = await fetchMyBookings({ status, page });
      setState({ loading: false, data, error: "" });
    } catch (e) {
      setState({ loading: false, data: null, error: e.message });
    }
  }, [status, page]);

  useEffect(() => { load(); }, [load]);

  const chooseTab = (id) => { setStatus(id); setPage(1); };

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

  const { loading, data, error } = state;
  const bookings = data?.bookings ?? [];

  return (
    <>
      <Topbar title="My Bookings" />

      <div className="mx-auto max-w-3xl space-y-5 pb-12">

      <div role="tablist" aria-label="Filter bookings" className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id || "all"} type="button" role="tab" aria-selected={status === t.id}
            onClick={() => chooseTab(t.id)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              status === t.id ? "border-transparent bg-(--sidebar) text-white" : "border-(--line) bg-(--surface) text-(--ink)"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading bookings">
          {[0, 1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-(--line)" />)}
        </div>
      ) : error ? (
        <div className="card space-y-3 p-5 text-center">
          <p role="alert" className="text-sm text-red-600">{error}</p>
          <button type="button" className="btn btn-primary" onClick={load}>Try again</button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="card space-y-3 p-8 text-center">
          <p className="font-semibold text-(--ink)">{status ? "No bookings here." : "You have no bookings yet."}</p>
          <p className="text-sm text-(--ink-soft)">Find a turf and pick a time to get started.</p>
          <div><Link to="/player/turfs" className="btn btn-primary inline-flex">Explore turfs</Link></div>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {bookings.map((b) => (
              <BookingCard key={b._id} booking={b} onPay={() => { setPayError(""); setPayFor(b); }} />
            ))}
          </ul>
          {data.totalPages > 1 && (
            <nav className="flex items-center justify-between gap-3" aria-label="Pages">
              <button type="button" className="btn btn-outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span className="text-sm text-(--ink-soft)">Page {data.page} of {data.totalPages}</span>
              <button type="button" className="btn btn-outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </nav>
          )}
        </>
      )}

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
      </div>
    </>
  );
}

function BookingCard({ booking: b, onPay }) {
  const notify = useNotify();
  const [showReceipt, setShowReceipt] = useState(false);
  const left = useSecondsLeft(b.canPay ? b.holdExpiresAt : null);
  const holdOver = b.status === "pending_payment" && (!b.canPay || left === 0);
  // A reservation whose time ran out is shown as cancelled right away
  const cancelled = ["cancelled", "expired"].includes(b.status) || holdOver;
  const badge = holdOver ? BOOKING_BADGE.cancelled : BOOKING_BADGE[b.status] ?? { label: b.status, tone: "gray" };
  const p = b.payment;
  const reason = b.cancelReason || (holdOver ? "Payment was not completed." : "");
  // A payment that was started but never finished on a cancelled booking is simply "not paid"
  const unpaid = !p || (cancelled && p.status === "initiated");
   // Pay at turf: confirmed right away, the money is handed over at the venue
  const payAtTurf = b.paymentMethod === "cash" && !p && b.status === "confirmed";
  const paymentLabel = payAtTurf ? "Pay at turf" : unpaid ? "Not paid" : PAYMENT_STATUS_LABEL[p.status] ?? p.status;
  const paymentTone = payAtTurf ? "amber" : unpaid ? "gray" : PAYMENT_TONE[p.status] ?? "gray";

  // The same shape the receipt code uses elsewhere
  const receiptData = p && {
    payment: { ...p, currency: "NPR" },
    booking: {
      id: b._id, date: b.date, startTime: b.startTime, endTime: b.endTime,
      contactName: b.contactName, contactPhone: b.contactPhone, venue: b.venue,
    },
  };
  const printIt = () => {
    if (!printReceipt(receiptData)) notify({ type: "error", title: "Could not open the receipt", message: "Allow pop-ups for this site and try again." });
  };

  return (
    <li className="card space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-(--ink)">{b.venue?.name ?? "Turf"}</h2>
          <p className="text-sm text-(--ink-soft)">
            {weekdayShort(b.date)}, {dayOfMonth(b.date)} {monthShort(b.date)} · {to12h(b.startTime)} – {to12h(b.endTime)}
          </p>
        </div>
        <p className="text-base font-semibold text-(--ink)">{formatRs(b.price)}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="space-y-1.5 rounded-xl border border-(--line) p-3">
          <p className="text-(--ink-soft)">Booking</p>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>
        <div className="space-y-1.5 rounded-xl border border-(--line) p-3">
          <p className="text-(--ink-soft)">Payment{p && !unpaid ? ` · ${METHOD_LABEL[p.method] ?? p.method}` : ""}</p>
          <Badge tone={paymentTone}>{paymentLabel}</Badge>
        </div>
      </div>

      {p?.status === "succeeded" && p.refundRequired && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Your payment was received, but this time was taken before it finished. Your money will be refunded.
        </p>
      )}

      {payAtTurf && (
        <p className="text-sm text-(--ink-soft)">
          Pay <span className="font-semibold text-(--ink)">{formatRs(b.price)}</span> at the turf when you arrive.
        </p>
      )}

      {cancelled && reason && (
        <p className="rounded-xl bg-(--line) px-4 py-3 text-sm text-(--ink)">
          <span className="font-semibold">Reason:</span> {reason}
        </p>
      )}

      {b.status === "pending_payment" && !holdOver && (
        <p className="text-sm text-(--ink-soft)">
          This time is reserved for <span className="font-semibold text-(--ink)">{mmss(left)}</span>. Pay before it ends.
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {b.canPay && !holdOver && (
          <button type="button" className="btn btn-primary" onClick={onPay}>
            {p?.status === "initiated" ? "Continue payment" : "Pay now"}
          </button>
        )}
        {b.canPay && !holdOver && p?.status === "initiated" && (
          <Link to={`/player/payment/result?payment=${p.id}`} className="btn btn-outline">Check payment status</Link>
        )}
        {p?.status === "succeeded" && (
          <button type="button" className="btn btn-outline" aria-expanded={showReceipt} onClick={() => setShowReceipt((v) => !v)}>
            <Receipt size={16} /> Receipt <ChevronDown size={16} className={showReceipt ? "rotate-180" : ""} />
          </button>
        )}
        {cancelled ? (
          b.venue?._id && <Link to={`/player/turfs/${b.venue._id}`} className="btn btn-outline">Book again</Link>
        ) : null}
      </div>

      {showReceipt && receiptData && (
        <div className="space-y-3">
          <ReceiptCard data={receiptData} />
          <button type="button" className="btn btn-outline" onClick={printIt}>Print / save receipt</button>
        </div>
      )}
    </li>
  );
}