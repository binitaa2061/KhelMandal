import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { CheckCircle2, XCircle, Clock, Loader2, AlertTriangle, Receipt } from "lucide-react";
import Modal from "../../components/Modal";
import ReceiptCard from "../../components/ReceiptCard";
import ChooseMethodModal from "../../components/ChooseMethodModal";
import { useNotify } from "../../context/NotificationContext";
import { getPayment, startPayment, cancelPayment } from "../../lib/bookingApi";
import { clearPendingPayment } from "../../lib/pendingPayment";
import { goToGateway } from "../../lib/gateway";
import { printReceipt, METHOD_LABEL } from "../../lib/receipt";
import { formatRs } from "../../lib/format";
import { to12h } from "../../lib/venueFields";
import { weekdayShort, dayOfMonth, monthShort } from "../../lib/dates";

const POLL_MS = 4000;
const MAX_POLLS = 15; // about a minute of automatic checking

// Each result happens once: remembered per payment so a refresh doesn't repeat popups
const alreadyShown = (key) => {
  try { return sessionStorage.getItem(key) === "1"; } catch { return false; }
};
const markShown = (key) => { try { sessionStorage.setItem(key, "1"); } catch { /* ignore */ } };

function useSecondsLeft(iso) {
  const [left, setLeft] = useState(() => (iso ? Math.max(0, Math.floor((new Date(iso) - Date.now()) / 1000)) : 0));
  useEffect(() => {
    if (!iso) return undefined;
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(iso) - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [iso]);
  return left;
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// Works out which screen to show, using only what the backend recorded
export function viewFor(data) {
  const { payment, bookingConfirmed } = data;
  if (payment.status === "succeeded") {
    if (bookingConfirmed) return "success";
    return payment.refundRequired ? "paid_slot_lost" : "processing";
  }
  if (payment.status === "initiated") return "pending";
  if (payment.status === "cancelled") return "cancelled";
  return "failed"; // failed, expired, superseded
}

export default function PaymentResult() {
  const [params] = useSearchParams();
  const paymentId = params.get("payment");
  const cameBack = params.get("from") === "back";
  const notify = useNotify();
  const navigate = useNavigate();

  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const [polls, setPolls] = useState(0);
  const [popup, setPopup] = useState(false);
  const [cancelPopup, setCancelPopup] = useState(false);
  const [chooser, setChooser] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const working = useRef(false);

  const load = useCallback(async () => {
    try {
      const { data } = await getPayment(paymentId);
      setState({ loading: false, data, error: "" });
      return data;
    } catch (e) {
      setState((s) => ({ loading: false, data: s.data, error: e.message }));
      return null;
    }
  }, [paymentId]);

  // The player is here now, so forget the "left for payment" marker
  useEffect(() => { clearPendingPayment(); }, []);

  // First load
  useEffect(() => { if (paymentId) load(); else setState({ loading: false, data: null, error: "" }); }, [paymentId, load]);

  const view = state.data ? viewFor(state.data) : null;

  // Keep checking while the payment is not final (the backend asks the gateway each time)
  useEffect(() => {
    if (!state.data || !["pending", "processing"].includes(view) || polls >= MAX_POLLS) return undefined;
    const t = setTimeout(async () => { await load(); setPolls((p) => p + 1); }, POLL_MS);
    return () => clearTimeout(t);
  }, [state.data, view, polls, load]);

  // Notifications and the popups, once per payment
  useEffect(() => {
    if (!state.data) return;
    const { payment, booking } = state.data;
    const key = `km_notified_${payment.id}_${view}`;
    if (alreadyShown(key)) return;
    if (view === "success") {
      markShown(key);
      notify({ type: "success", title: "Payment successful", message: `${formatRs(payment.amount)} paid with ${METHOD_LABEL[payment.method]}.` });
      notify({ type: "success", title: "Booking confirmed", message: booking?.venue?.name ?? "Your booking is confirmed." });
      setPopup(true);
    } else if (view === "cancelled") {
      markShown(key);
      notify({ type: "error", title: "Payment cancelled", message: "No money was taken. Your booking is not confirmed." });
      setCancelPopup(true);
    } else if (view === "failed") {
      markShown(key);
      notify({ type: "error", title: "Payment unsuccessful", message: "Your booking is not confirmed." });
    } else if (view === "paid_slot_lost") {
      markShown(key);
      notify({ type: "error", title: "Payment received, booking not confirmed", message: "The time was taken before payment finished. A refund is needed." });
    }
  }, [state.data, view, notify]);

  const holdLeft = useSecondsLeft(state.data?.booking?.status === "pending_payment" ? state.data.booking.holdExpiresAt : null);

  const pay = async (method) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setActionError("");
    try {
      const { data } = await startPayment(state.data.booking.id, method);
      goToGateway(data.redirect);
    } catch (e) {
      working.current = false;
      setBusy(false);
      setActionError(e.message);
    }
  };

  const checkAgain = async () => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    await load();
    setPolls(0);
    working.current = false;
    setBusy(false);
  };

  const cancelIt = async () => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setActionError("");
    try {
      const { data } = await cancelPayment(paymentId);
      setState({ loading: false, data, error: "" });
    } catch (e) {
      setActionError(e.message);
    } finally {
      working.current = false;
      setBusy(false);
    }
  };

  const printIt = () => {
    if (!printReceipt(state.data)) notify({ type: "error", title: "Could not open the receipt", message: "Allow pop-ups for this site and try again." });
  };

  // ---------- Screens ----------
  if (!paymentId) {
    return <Shell icon={AlertTriangle} tone="red" title="We couldn't find that payment" text="Open My Bookings to see the status of your bookings." actions={<Link to="/player/bookings" className="btn btn-primary">My Bookings</Link>} />;
  }
  if (state.loading) {
    return (
      <Shell icon={Loader2} spin title="Checking your payment" text="Please wait while we confirm it with the payment service. Don't close this page." />
    );
  }
  if (!state.data) {
    return (
      <Shell icon={AlertTriangle} tone="red" title="We couldn't check your payment" text={state.error || "Something went wrong."}
        actions={<button type="button" className="btn btn-primary" onClick={checkAgain} disabled={busy}>Try again</button>} />
    );
  }

  const { payment, booking, canRetry } = state.data;
  const when = booking ? `${weekdayShort(booking.date)}, ${dayOfMonth(booking.date)} ${monthShort(booking.date)} · ${to12h(booking.startTime)} – ${to12h(booking.endTime)}` : "";
  const retryButtons = (
    <>
      <button type="button" className="btn btn-primary" disabled={busy} onClick={() => pay("esewa")}>{busy ? "Please wait…" : "Pay with eSewa"}</button>
      <button type="button" className="btn btn-outline" disabled={busy} onClick={() => pay("khalti")}>Pay with Khalti</button>
    </>
  );
  const bookAgain = booking?.venue?._id
    ? <Link to={`/player/turfs/${booking.venue._id}`} className="btn btn-primary">Choose a time again</Link>
    : <Link to="/player/turfs" className="btn btn-primary">Explore turfs</Link>;

  let screen;
  if (view === "success") {
    screen = (
      <Shell icon={CheckCircle2} tone="green" title="Payment successful" text="Your booking is confirmed.">
        <StatusPair payment="Paid" booking="Confirmed" tone="green" />
        <ReceiptCard data={state.data} />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link to="/player/bookings" className="btn btn-primary">View my bookings</Link>
          <button type="button" className="btn btn-outline" onClick={printIt}><Receipt size={16} /> Print / save receipt</button>
        </div>
      </Shell>
    );
  } else if (view === "paid_slot_lost") {
    screen = (
      <Shell icon={AlertTriangle} tone="red" title="Payment received, booking not confirmed"
        text="Someone else took this time before your payment finished. Your money will be refunded. Please keep the reference below.">
        <StatusPair payment="Paid" booking="Not confirmed" tone="red" />
        <ReceiptCard data={state.data} />
        <div className="flex flex-col gap-2 sm:flex-row">{bookAgain}</div>
      </Shell>
    );
  } else if (view === "pending" || view === "processing") {
    screen = (
      <Shell icon={Clock} tone="amber" title="Waiting for payment confirmation"
        text={view === "processing" ? "Your payment was received. We are confirming your booking." : "We have not received a confirmation from the payment service yet. This page checks again by itself."}>
        <StatusPair payment="Pending" booking="Not confirmed yet" tone="amber" />
        {cameBack && (
          <p className="rounded-xl bg-(--line) px-4 py-3 text-sm text-(--ink)">
            You left the payment page without finishing. You can try again, choose another method, or cancel this payment.
          </p>
        )}
        <p className="text-sm text-(--ink-soft)">{booking?.venue?.name} · {when}</p>
        {booking?.status === "pending_payment" && holdLeft > 0 && (
          <p className="text-sm text-(--ink-soft)">Your slot is held for <span className="font-semibold text-(--ink)">{mmss(holdLeft)}</span>.</p>
        )}
        {booking?.status === "pending_payment" && holdLeft === 0 && (
          <p className="text-sm text-red-600">The reservation time has run out. If you already paid, press "Check payment status".</p>
        )}
        {actionError && <p role="alert" className="text-sm text-red-600">{actionError}</p>}
        {canRetry && view === "pending" ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => pay(payment.method)}>
              {busy ? "Please wait…" : "Try again"}
            </button>
            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { setActionError(""); setChooser(true); }}>
              Choose another method
            </button>
            <button type="button" className="btn btn-outline" disabled={busy} onClick={cancelIt}>Cancel payment</button>
          </div>
        ) : null}
        <button type="button" className="self-center text-sm font-medium text-(--ink-soft) underline disabled:opacity-60" onClick={checkAgain} disabled={busy}>
          {busy ? "Checking…" : "Already paid? Check payment status"}
        </button>
      </Shell>
    );
  } else {
    const cancelled = view === "cancelled";
    screen = (
      <Shell icon={XCircle} tone="red" title={cancelled ? "Payment cancelled" : "Payment unsuccessful"}
        text={cancelled ? "You cancelled the payment. No money was taken." : "The payment did not go through. No booking was confirmed."}>
        <StatusPair payment={cancelled ? "Cancelled" : "Failed"} booking={cancelled ? "Cancelled" : "Not confirmed"} tone="red" />
        <p className="text-sm text-(--ink-soft)">{booking?.venue?.name} · {when}</p>
        {canRetry ? (
          <>
            <p className="text-sm text-(--ink-soft)">Your slot is still held for <span className="font-semibold text-(--ink)">{mmss(holdLeft)}</span>. Try again:</p>
            {actionError && <p role="alert" className="text-sm text-red-600">{actionError}</p>}
            <div className="flex flex-col gap-2 sm:flex-row">{retryButtons}</div>
          </>
        ) : (
          <>
          <p className="text-sm text-(--ink-soft)">{cancelled ? "Your booking was cancelled and this time is open to everyone again." : "The reservation has ended, so the slot is open to others again."}</p>
            <div className="flex flex-col gap-2 sm:flex-row">{bookAgain}</div>
          </>
        )}
      </Shell>
    );
  }

  return (
    <>
      {screen}
      {chooser && (
        <ChooseMethodModal
          currentMethod={payment.method}
          busy={busy}
          error={actionError}
          onClose={() => setChooser(false)}
          onPay={pay}
        />
      )}
      {cancelPopup && (
        <Modal
          title="Payment cancelled"
          subtitle="No money was taken and your booking is not confirmed."
          onClose={() => setCancelPopup(false)}
          footer={
            <button type="button" className="btn btn-primary flex-1" onClick={() => navigate("/player/turfs")}>Go back</button>
          }
        >
          <div className="flex flex-col items-center gap-2 py-2 text-center">
            <XCircle size={40} className="text-red-600" />
            {booking?.venue?.name && <p className="font-semibold text-(--ink)">{booking.venue.name}</p>}
            {when && <p className="text-sm text-(--ink-soft)">{when}</p>}
          </div>
        </Modal>
      )}
      {popup && (
        <Modal
          title="Booking confirmed"
          subtitle="Your payment was verified and your slot is yours."
          onClose={() => setPopup(false)}
          footer={
            <>
              <button type="button" className="btn btn-outline flex-1" onClick={printIt}>View receipt</button>
              <button type="button" className="btn btn-primary flex-1" onClick={() => setPopup(false)}>Done</button>
            </>
          }
        >
          <div className="flex flex-col items-center gap-2 py-2 text-center">
            <CheckCircle2 size={40} className="text-emerald-600" />
            <p className="font-semibold text-(--ink)">{booking?.venue?.name}</p>
            <p className="text-sm text-(--ink-soft)">{when}</p>
          </div>
        </Modal>
      )}
    </>
  );
}

function StatusPair({ payment, booking, tone }) {
  const color = { green: "text-emerald-600", red: "text-red-600", amber: "text-amber-600" }[tone];
  return (
    <div className="grid grid-cols-2 gap-3 text-sm">
      <div className="rounded-xl border border-(--line) p-3">
        <p className="text-(--ink-soft)">Payment</p>
        <p className={`font-semibold ${color}`}>{payment}</p>
      </div>
      <div className="rounded-xl border border-(--line) p-3">
        <p className="text-(--ink-soft)">Booking</p>
        <p className={`font-semibold ${color}`}>{booking}</p>
      </div>
    </div>
  );
}

function Shell({ icon: Icon, tone, spin, title, text, actions, children }) {
  const color = { green: "text-emerald-600", red: "text-red-600", amber: "text-amber-600" }[tone] ?? "text-(--ink-soft)";
  return (
    <div className="mx-auto max-w-xl py-6 pb-12">
      <div className="card space-y-4 p-5 sm:p-6" role="status" aria-live="polite">
        <div className="flex flex-col items-center gap-2 text-center">
          <Icon size={44} className={`${color} ${spin ? "animate-spin" : ""}`} />
          <h1 className="text-xl font-semibold text-(--ink)">{title}</h1>
          {text && <p className="text-sm text-(--ink-soft)">{text}</p>}
        </div>
        {children}
        {actions && <div className="flex justify-center">{actions}</div>}
      </div>
    </div>
  );
}