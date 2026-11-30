import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Wallet, Smartphone, Landmark, Banknote, Loader2, CalendarDays, Clock, CheckCircle2 } from "lucide-react";
import Modal from "./Modal";
import { Field, FormError } from "./AuthCard";
import { useAuth } from "../context/AuthContext";
import { useNotify } from "../context/NotificationContext";
import { nameProblem } from "../lib/nameRules";
import { phoneProblem } from "../lib/nepalPhone";
import { createBooking, startPayment } from "../lib/bookingApi";
import { goToGateway } from "../lib/gateway";
import { rememberPendingPayment } from "../lib/pendingPayment";
import { formatRs } from "../lib/format";
import { to12h } from "../lib/venueFields";
import { weekdayShort, dayOfMonth, monthShort } from "../lib/dates";
import { durationLabel } from "../lib/bookingMath";

const REDIRECT_SLOW_MS = 8000; // after this, offer a way out if the payment page has not opened
const HOLD_MINUTES = 10; // shown to the player; the backend enforces the real hold

// Bank transfer is shown but cannot be chosen yet
const METHODS = [
  { id: "esewa", label: "eSewa", note: "Pay online with your eSewa wallet", icon: Wallet, enabled: true },
  { id: "khalti", label: "Khalti", note: "Pay online with your Khalti wallet", icon: Smartphone, enabled: true },
  { id: "bank", label: "Bank transfer", note: "Coming soon", icon: Landmark, enabled: false },
  { id: "cash", label: "Pay at turf", note: "Booking is confirmed now. Pay when you arrive.", icon: Banknote, enabled: true },
];

const METHOD_NAME = { esewa: "eSewa", khalti: "Khalti" };

// booking = { venue, date, startTime, endTime, durationMinutes, total }
// onBooked runs after a Pay at turf booking is confirmed and the player closes the popup
export default function BookingFlow({ booking, onClose, onSlotTaken, onBooked }) {
  const { user } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const [step, setStep] = useState("details"); // details -> method -> done (Pay at turf only)
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState("");
  const [touched, setTouched] = useState({ name: false, phone: false });
  const [method, setMethod] = useState("");
  const [busy, setBusy] = useState(false);
  const [redirecting, setRedirecting] = useState("");
  const [error, setError] = useState("");
  const [slotTaken, setSlotTaken] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const [slow, setSlow] = useState(false);
  const redirectData = useRef(null); // what the backend prepared, kept in case we must open it again
  const working = useRef(false); // blocks double clicks even before React re-renders

  // Coming back with the browser's Back button from the payment page
  useEffect(() => {
    const onShow = (e) => { if (e.persisted) { working.current = false; setBusy(false); setRedirecting(""); } };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // If the payment page does not open, don't leave the player stuck on the spinner
  useEffect(() => {
    if (!redirecting) { setSlow(false); return undefined; }
    const t = setTimeout(() => setSlow(true), REDIRECT_SLOW_MS);
    return () => clearTimeout(t);
  }, [redirecting]);

  const openAgain = () => {
    try {
      goToGateway(redirectData.current);
    } catch (e) {
      setError(e.message);
      leaveRedirect();
    }
  };

  // Back to the payment method step (the reserved slot and payment attempt are kept)
  const leaveRedirect = () => {
    working.current = false;
    setBusy(false);
    setRedirecting("");
    setSlow(false);
  };

  const nameError = nameProblem(name);
  const phoneError = phoneProblem(phone, touched.phone);
  const phoneBlocking = phoneProblem(phone, true);
  const detailsOk = !nameError && !phoneBlocking;
  const locked = busy || Boolean(redirecting);

  const goToMethods = () => {
    setTouched({ name: true, phone: true });
    if (detailsOk) setStep("method");
  };

  const confirm = async () => {
    if (working.current || !method || !detailsOk) return;
    working.current = true;
    setBusy(true);
    setError("");
    try {
      let id = bookingId;
      if (!id) {
        const { data } = await createBooking({
          venueId: booking.venue._id,
          date: booking.date,
          startTime: booking.startTime,
          durationMinutes: booking.durationMinutes,
          contactName: name.trim(),
          contactPhone: phone.trim(),
          paymentMethod: method,
        });
        id = data.booking._id;
        setBookingId(id);
      }

      // Pay at turf: the booking is already confirmed, nothing to pay online
      if (method === "cash") {
        setStep("done");
        working.current = false;
        setBusy(false);
        notify({
          type: "success",
          title: "Booking confirmed",
          message: `${booking.venue.name} · ${weekdayShort(booking.date)}, ${dayOfMonth(booking.date)} ${monthShort(booking.date)}, ${to12h(booking.startTime)}. Pay at the turf.`,
        });
        return;
      }

      const { data: pay } = await startPayment(id, method);
      redirectData.current = pay.redirect;
      setRedirecting(method);
      if (pay.payment?.id) rememberPendingPayment(pay.payment.id);
      goToGateway(pay.redirect);
      // The page now leaves for the payment site; working stays true on purpose
    } catch (e) {
      working.current = false;
      setRedirecting("");
      setBusy(false);
      if (e.status === 409) {
        setSlotTaken(true);
        setError(e.message);
      } else if (e.status === 410) {
        setBookingId(null);
        setError("Your reservation ran out of time. Press Confirm booking to reserve the slot again.");
      } else {
        setError(e.message || "Something went wrong. Please try again.");
      }
    }
  };

  const summary = (
    <div className="space-y-2 rounded-xl border border-(--line) bg-(--page) p-4 text-sm">
      <p className="font-semibold text-(--ink)">{booking.venue.name}</p>
      <p className="flex items-center gap-2 text-(--ink-soft)">
        <CalendarDays size={15} /> {weekdayShort(booking.date)}, {dayOfMonth(booking.date)} {monthShort(booking.date)}
      </p>
      <p className="flex items-center gap-2 text-(--ink-soft)">
        <Clock size={15} /> {to12h(booking.startTime)} – {to12h(booking.endTime)} ({durationLabel(booking.durationMinutes)})
      </p>
    </div>
  );

  // ----- Waiting for the redirect -----
  if (redirecting) {
    return (
      <Modal title={`Taking you to ${METHOD_NAME[redirecting]}`} locked>
        <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
          <Loader2 className="animate-spin text-(--ink-soft)" size={32} />
          <p className="text-sm text-(--ink-soft)">
            Your slot is reserved. Please don't close or refresh this page.
          </p>
          {slow && (
            <div className="w-full space-y-3 border-t border-(--line) pt-4">
              <p className="text-sm text-(--ink)">
                {METHOD_NAME[redirecting]} is taking longer than usual to open. Your slot stays reserved for {HOLD_MINUTES} minutes.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" className="btn btn-primary flex-1" onClick={openAgain}>Open {METHOD_NAME[redirecting]} again</button>
                <button type="button" className="btn btn-outline flex-1" onClick={leaveRedirect}>Go back</button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    );
  }

  // ----- Popup 1: name and phone -----
  if (step === "details") {
    return (
      <Modal
        title="Your details"
        subtitle="We use these for your booking."
        onClose={onClose}
        footer={
          <>
            <button type="button" className="btn btn-outline flex-1" onClick={onClose}>Go back</button>
            <button type="button" className="btn btn-primary flex-1" onClick={goToMethods}>
              Choose payment method
            </button>
          </>
        }
      >
        {summary}
        {bookingId && (
          <p className="rounded-xl bg-(--line) px-4 py-3 text-sm text-(--ink-soft)">
            Your slot is already reserved, so these details can't be changed now.
          </p>
        )}
        <Field label="Full name" htmlFor="bk-name" error={touched.name || name ? nameError : ""}>
          <input
            id="bk-name" className="field" autoComplete="name" value={name} readOnly={Boolean(bookingId)}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            placeholder="Name"
          />
        </Field>
        <Field label="Mobile number" htmlFor="bk-phone" error={phoneError}>
          <div className="flex gap-2">
            <span className="field flex w-auto shrink-0 items-center text-(--ink-soft)" aria-hidden="true">+977</span>
            <input
              id="bk-phone" className="field" inputMode="tel" autoComplete="tel-national" value={phone}
              readOnly={Boolean(bookingId)}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
              placeholder="98XXXXXXXX"
            />
          </div>
        </Field>
      </Modal>
    );
  }

  // ----- Pay at turf: booking confirmed -----
  if (step === "done") {
    const finish = () => { onBooked?.(); onClose(); };
    return (
      <Modal
        title="Booking confirmed"
        subtitle={`Pay ${formatRs(booking.total)} at the turf when you arrive.`}
        onClose={finish}
        footer={
          <>
            <button type="button" className="btn btn-outline flex-1" onClick={() => { onBooked?.(); navigate("/player/bookings"); }}>
              View my bookings
            </button>
            <button type="button" className="btn btn-primary flex-1" onClick={finish}>Done</button>
          </>
        }
      >
        <div className="flex flex-col items-center gap-2 py-1 text-center">
          <CheckCircle2 size={40} className="text-emerald-600" />
          <p className="text-sm text-(--ink-soft)">Your slot is yours. No online payment is needed.</p>
        </div>
        {summary}
      </Modal>
    );
  }

  // ----- Popup 2: payment method -----
  return (
    <Modal
      title="Choose payment method"
      subtitle={method === "cash"
        ? "Your booking is confirmed straight away. You pay at the turf when you arrive."
        : `Your slot is held for ${HOLD_MINUTES} minutes while you pay.`}
      onClose={onClose}
      locked={locked}
      footer={
        <>
          <button type="button" className="btn btn-outline flex-1" disabled={busy} onClick={() => { setError(""); setStep("details"); }}>
            Go back
          </button>
          <button type="button" className="btn btn-primary flex-1" disabled={!method || busy} onClick={confirm}>
            {busy ? <><Loader2 size={16} className="animate-spin" /> Please wait…</> : "Confirm booking"}
          </button>
        </>
      }
    >
      {summary}

      <div className="space-y-1.5 rounded-xl border border-(--line) p-4 text-sm" aria-label="Payment breakdown">
        <div className="flex justify-between text-(--ink-soft)">
          <span>{formatRs(booking.ratePerHour)} × {booking.durationMinutes / 60} {booking.durationMinutes === 60 ? "hour" : "hours"}</span>
          <span>{formatRs(booking.total)}</span>
        </div>
        <div className="flex justify-between text-(--ink-soft)"><span>Fees</span><span>{formatRs(0)}</span></div>
        <div className="flex justify-between border-t border-(--line) pt-2 font-semibold text-(--ink)">
          <span>Total to pay</span><span>{formatRs(booking.total)}</span>
        </div>
      </div>

      <div role="radiogroup" aria-label="Payment method" className="space-y-2">
        {METHODS.map(({ id, label, note, icon: Icon, enabled }) => {
          const selected = method === id;
          return (
            <button
              key={id} type="button" role="radio" aria-checked={selected}
              disabled={!enabled || busy}
              onClick={() => { setMethod(id); setError(""); }}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                selected ? "border-transparent bg-(--sidebar) text-white" : "border-(--line) bg-(--surface) text-(--ink)"
              }`}
            >
              <Icon size={20} className="shrink-0" />
              <span className="flex-1">
                <span className="block text-sm font-semibold">{label}</span>
                <span className={`block text-xs ${selected ? "text-white/80" : "text-(--ink-soft)"}`}>{note}</span>
              </span>
            </button>
          );
        })}
      </div>

      <FormError>{error}</FormError>
      {slotTaken && (
        <button type="button" className="btn btn-outline w-full" onClick={() => { onSlotTaken?.(); onClose(); }}>
          Pick another time
        </button>
      )}
    </Modal>
  );
}