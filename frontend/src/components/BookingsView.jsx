import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import BookingCard from "./BookingCard";
import CancelBookingModal from "./CancelBookingModal";
import ChooseMethodModal from "./ChooseMethodModal";
import { useNotify } from "../context/NotificationContext";
import { fetchMyBookings, startPayment } from "../lib/bookingApi";
import { goToGateway } from "../lib/gateway";
import { rememberPendingPayment } from "../lib/pendingPayment";
import { formatRs } from "../lib/format";

// Tabs + list of the player's bookings. Used by "My Bookings" (actions on) and "History" (read-only).
// tabs: [{ id, view, label, empty }]
export default function BookingsView({ tabs, actions = false, emptyLink }) {
  const notify = useNotify();
  const [tab, setTab] = useState(tabs[0].id);
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const [payFor, setPayFor] = useState(null);
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState("");
  const [cancelFor, setCancelFor] = useState(null);
  const working = useRef(false);
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const { data } = await fetchMyBookings({ view: current.view, page });
      setState({ loading: false, data, error: "" });
    } catch (e) {
      setState({ loading: false, data: null, error: e.message });
    }
  }, [current.view, page]);

  useEffect(() => { load(); }, [load]);

  const chooseTab = (id) => { setTab(id); setPage(1); };

  const pay = async (method) => {
    if (working.current || !payFor) return;
    working.current = true;
    setPayBusy(true);
    setPayError("");
    try {
      const { data } = await startPayment(payFor._id, method);
      if (data.payment?.id) rememberPendingPayment(data.payment.id);
      goToGateway(data.redirect);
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

  const cancelled = () => {
    setCancelFor(null);
    notify({ type: "success", title: "Booking cancelled", message: "The time is free again. You can find it under History." });
    load();
  };

  const { loading, data, error } = state;
  const bookings = data?.bookings ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-12">
      <div role="tablist" aria-label="Filter bookings" className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id} type="button" role="tab" aria-selected={tab === t.id}
            onClick={() => chooseTab(t.id)}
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
        <div className="card space-y-3 p-8 text-center">
          <p className="font-semibold text-(--ink)">{current.empty}</p>
          {emptyLink && <div><Link to={emptyLink.to} className="btn btn-primary inline-flex">{emptyLink.label}</Link></div>}
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {bookings.map((b) => (
              <BookingCard
                key={b._id}
                booking={b}
                onPay={actions ? () => { setPayError(""); setPayFor(b); } : undefined}
                onCancel={actions ? () => setCancelFor(b) : undefined}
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
      {cancelFor && (
        <CancelBookingModal
          booking={cancelFor}
          onClose={() => { setCancelFor(null); load(); }}
          onDone={cancelled}
        />
      )}
    </div>
  );
}