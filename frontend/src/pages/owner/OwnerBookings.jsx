import { useCallback, useEffect, useState } from "react";
import { Phone } from "lucide-react";
import Topbar from "../../components/Topbar";
import Modal from "../../components/Modal";
import CancelBookingModal from "../../components/CancelBookingModal";
import { useNotify } from "../../context/NotificationContext";
import { fetchOwnerBookings, markCashPaid } from "../../lib/ownerApi";
import { formatRs } from "../../lib/format";
import { to12h } from "../../lib/venueFields";
import { weekdayShort, dayOfMonth, monthShort } from "../../lib/dates";
import { durationText } from "../../lib/timeText";
import { METHOD_LABEL } from "../../lib/receipt";

const TABS = [
  { id: "all", label: "All", empty: "No bookings yet." },
  { id: "today", label: "Today", empty: "No games today." },
  { id: "upcoming", label: "Upcoming", empty: "No upcoming games." },
  { id: "awaiting", label: "Awaiting payment", empty: "No cash payments are waiting." },
  { id: "completed", label: "Completed", empty: "No completed games yet." },
  { id: "cancelled", label: "Cancelled", empty: "No cancelled bookings." },
];

const TONE = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
};
const Badge = ({ tone, children }) => (
  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[tone]}`}>{children}</span>
);

function OwnerBookingCard({ b, onPaid, onCancel }) {
  const cancelled = b.status === "cancelled";
  const overdue = b.cashDue && b.overdueMinutes > 0;
  const playerName = b.player?.name || b.contactName;

  let booking = { label: "Confirmed", tone: "green" };
  if (cancelled) booking = { label: "Cancelled", tone: "red" };
  else if (b.finished) booking = { label: "Completed", tone: "green" };

  let payment;
  if (cancelled) payment = null;
  else if (b.paymentMethod === "cash") {
    payment = b.cashPaid ? { label: "Paid at turf", tone: "green" }
      : overdue ? { label: "Overdue", tone: "red" } : { label: "To collect at turf", tone: "amber" };
  } else payment = { label: `Paid online · ${METHOD_LABEL[b.paymentMethod] ?? b.paymentMethod}`, tone: "green" };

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

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-(--ink)">
        <span className="font-medium">{playerName}</span>
        <a href={`tel:${b.contactPhone}`} className="inline-flex items-center gap-1.5 text-(--ink-soft) hover:text-(--ink)">
          <Phone size={14} aria-hidden="true" /> {b.contactPhone}
        </a>
      </p>

      <div className="flex flex-wrap gap-2">
        <Badge tone={booking.tone}>{booking.label}</Badge>
        {payment && <Badge tone={payment.tone}>{payment.label}</Badge>}
      </div>

      {overdue && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          The game ended {durationText(b.overdueMinutes)} ago and the cash has not been marked as received.
        </p>
      )}
      {cancelled && b.cancelReason && (
        <p className="rounded-xl bg-(--line) px-4 py-3 text-sm text-(--ink)">
          <span className="font-semibold">Reason:</span> {b.cancelReason}
          {b.cancellation?.cancelledByRole && <span className="text-(--ink-soft)"> · cancelled by the {b.cancellation.cancelledByRole}</span>}
        </p>
      )}

      {(b.cashDue || b.canCancel) && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {b.cashDue && <button type="button" className="btn btn-primary" onClick={onPaid}>Mark as paid</button>}
          {b.canCancel && <button type="button" className="btn btn-outline text-red-600" onClick={onCancel}>Cancel booking</button>}
        </div>
      )}
    </li>
  );
}

export default function OwnerBookings() {
  const notify = useNotify();
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const [payFor, setPayFor] = useState(null);
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState("");
  const [cancelFor, setCancelFor] = useState(null);
  const current = TABS.find((t) => t.id === tab);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const { data } = await fetchOwnerBookings({ view: tab, page });
      setState({ loading: false, data, error: "" });
    } catch (e) {
      setState({ loading: false, data: null, error: e.message });
    }
  }, [tab, page]);
  useEffect(() => { load(); }, [load]);

  const confirmPaid = async () => {
    setPayBusy(true);
    setPayError("");
    try {
      await markCashPaid(payFor._id);
      setPayFor(null);
      setPayBusy(false);
      notify({ type: "success", title: "Marked as paid", message: `${formatRs(payFor.price)} received from ${payFor.contactName}.` });
      load();
    } catch (e) {
      setPayBusy(false);
      setPayError(e.message);
    }
  };

  const cancelled = () => {
    setCancelFor(null);
    notify({ type: "success", title: "Booking cancelled", message: "The time is free again. The player can see the reason." });
    load();
  };

  const { loading, data, error } = state;
  const bookings = data?.bookings ?? [];

  return (
    <>
      <Topbar title="Bookings" />
      <div className="mx-auto max-w-3xl space-y-5 pb-12">
        <div role="tablist" aria-label="Filter bookings" className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <button
              key={t.id} type="button" role="tab" aria-selected={tab === t.id}
              onClick={() => { setTab(t.id); setPage(1); }}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                tab === t.id ? "border-transparent bg-(--sidebar) text-white" : "border-(--line) bg-(--surface) text-(--ink)"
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
          <div className="card p-8 text-center">
            <p className="font-semibold text-(--ink)">{current.empty}</p>
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {bookings.map((b) => (
                <OwnerBookingCard
                  key={b._id} b={b}
                  onPaid={() => { setPayError(""); setPayFor(b); }}
                  onCancel={() => setCancelFor(b)}
                />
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
      </div>

      {payFor && (
        <Modal
          title="Mark as paid?"
          subtitle={`Confirm that you received ${formatRs(payFor.price)} in cash from ${payFor.contactName}.`}
          onClose={payBusy ? undefined : () => setPayFor(null)}
          locked={payBusy}
          footer={
            <>
              <button type="button" className="btn btn-outline flex-1" onClick={() => setPayFor(null)} disabled={payBusy}>Not yet</button>
              <button type="button" className="btn btn-primary flex-1" onClick={confirmPaid} disabled={payBusy}>
                {payBusy ? "Saving…" : "Yes, mark as paid"}
              </button>
            </>
          }
        >
          {payError && <p role="alert" className="text-sm text-red-600">{payError}</p>}
        </Modal>
      )}
      {cancelFor && (
        <CancelBookingModal booking={cancelFor} onClose={() => { setCancelFor(null); load(); }} onDone={cancelled} />
      )}
    </>
  );
}
