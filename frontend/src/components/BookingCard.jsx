import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Receipt, ChevronDown } from "lucide-react";
import ReceiptCard from "./ReceiptCard";
import { useNotify } from "../context/NotificationContext";
import { printReceipt, METHOD_LABEL, PAYMENT_STATUS_LABEL } from "../lib/receipt";
import { formatRs } from "../lib/format";
import { to12h } from "../lib/venueFields";
import { weekdayShort, dayOfMonth, monthShort } from "../lib/dates";
import { durationText } from "../lib/timeText";

const TONE_CLASS = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  gray: "bg-(--line) text-(--ink-soft)",
};
const PAYMENT_TONE = { succeeded: "green", initiated: "amber", failed: "red", cancelled: "red", expired: "gray", superseded: "gray" };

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

// One booking. onPay / onCancel are optional: the History page passes neither.
export default function BookingCard({ booking: b, onPay, onCancel }) {
  const notify = useNotify();
  const [showReceipt, setShowReceipt] = useState(false);
  const left = useSecondsLeft(b.canPay ? b.holdExpiresAt : null);
  const holdOver = b.status === "pending_payment" && (!b.canPay || left === 0);
  const cancelled = ["cancelled", "expired"].includes(b.status) || holdOver;
  const p = b.payment;
  const reason = b.cancelReason || (holdOver ? "Payment was not completed within 10 minutes." : "");
  const unpaid = !p || (cancelled && p.status === "initiated");
  const overdue = b.cashDue && b.overdueMinutes > 0;

  // Booking badge
  let badge = { label: "Confirmed", tone: "green" };
  if (cancelled) badge = { label: "Cancelled", tone: "red" };
  else if (b.status === "pending_payment") badge = { label: "Not confirmed yet", tone: "amber" };
  else if (b.finished) badge = { label: "Completed", tone: "green" };

  // Payment badge
  let paymentLabel = unpaid ? "Not paid" : PAYMENT_STATUS_LABEL[p.status] ?? p.status;
  let paymentTone = unpaid ? "gray" : PAYMENT_TONE[p.status] ?? "gray";
  if (b.cashDue) { paymentLabel = overdue ? "Overdue" : "To pay at turf"; paymentTone = overdue ? "red" : "amber"; }
  if (b.cashPaid) { paymentLabel = "Paid at turf"; paymentTone = "green"; }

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

  const cancelClosed = onCancel && b.status === "confirmed" && !b.finished && !b.canCancel;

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

      {b.cashDue && !overdue && (
        <p className="text-sm text-(--ink-soft)">
          Pay <span className="font-semibold text-(--ink)">{formatRs(b.price)}</span> at the turf when you arrive.
        </p>
      )}
      {overdue && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Payment overdue: the game ended {durationText(b.overdueMinutes)} ago and {formatRs(b.price)} has not been paid.
        </p>
      )}

      {cancelled && reason && (
        <p className="rounded-xl bg-(--line) px-4 py-3 text-sm text-(--ink)">
          <span className="font-semibold">
            {b.cancellation?.cancelledByRole === "owner" ? "Cancelled by the turf: " : "Reason: "}
          </span>
          {reason}
        </p>
      )}

      {b.status === "pending_payment" && !holdOver && (
        <p className="text-sm text-(--ink-soft)">
          This time is reserved for <span className="font-semibold text-(--ink)">{mmss(left)}</span>. Pay before it ends.
        </p>
      )}

      {cancelClosed && (
        <p className="text-sm text-(--ink-soft)">
          Cancelling is closed. A booking can be cancelled up to {durationText(b.cancelCutoffMinutes)} before it starts.
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {onPay && b.canPay && !holdOver && (
          <button type="button" className="btn btn-primary" onClick={onPay}>
            {p?.status === "initiated" ? "Continue payment" : "Pay now"}
          </button>
        )}
        {onPay && b.canPay && !holdOver && p?.status === "initiated" && (
          <Link to={`/player/payment/result?payment=${p.id}`} className="btn btn-outline">Check payment status</Link>
        )}
        {onCancel && b.canCancel && (
          <button type="button" className="btn btn-outline text-red-600" onClick={onCancel}>Cancel booking</button>
        )}
        {p?.status === "succeeded" && (
          <button type="button" className="btn btn-outline" aria-expanded={showReceipt} onClick={() => setShowReceipt((v) => !v)}>
            <Receipt size={16} /> Receipt <ChevronDown size={16} className={showReceipt ? "rotate-180" : ""} />
          </button>
        )}
        {cancelled && b.venue?._id && (
          <Link to={`/player/turfs/${b.venue._id}`} className="btn btn-outline">Book again</Link>
        )}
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