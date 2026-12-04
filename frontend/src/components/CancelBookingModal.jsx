import { useEffect, useState } from "react";
import Modal from "./Modal";
import { cancelMyBooking, fetchCancellationReasons } from "../lib/bookingApi";

// Asks why the player is cancelling, then cancels. Calls onDone() after a successful cancel.
export default function CancelBookingModal({ booking, onClose, onDone }) {
  const [reasons, setReasons] = useState(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetchCancellationReasons()
      .then(({ data }) => live && setReasons(data.reasons || []))
      .catch((e) => live && (setReasons([]), setError(e.message)));
    return () => { live = false; };
  }, []);

  const label = (r) => r.label || r.text || r.name || String(r.code).replace(/_/g, " ");
  const needsNote = reason === "other";
  const canSubmit = reason && (!needsNote || note.trim().length >= 3) && !busy;

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await cancelMyBooking(booking._id, { reason, note: note.trim() || undefined });
      onDone();
    } catch (e) {
      setBusy(false);
      setError(e.message);
    }
  };

  return (
    <Modal
      title="Cancel this booking?"
      subtitle="Please tell us why. The time will become free for other players."
      onClose={busy ? undefined : onClose}
      locked={busy}
      footer={
        <>
          <button type="button" className="btn btn-outline flex-1" onClick={onClose} disabled={busy}>Keep booking</button>
          <button type="button" className="btn flex-1 bg-red-600 text-white hover:bg-red-700 disabled:opacity-50" onClick={submit} disabled={!canSubmit}>
            {busy ? "Cancelling…" : "Cancel booking"}
          </button>
        </>
      }
    >
      {reasons === null ? (
        <div className="h-24 animate-pulse rounded-xl bg-(--line)" />
      ) : (
        <fieldset className="space-y-2">
          <legend className="sr-only">Reason</legend>
          {reasons.map((r) => (
            <label key={r.code} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${reason === r.code ? "border-(--sidebar)" : "border-(--line)"}`}>
              <input type="radio" name="cancel-reason" value={r.code} checked={reason === r.code} onChange={() => setReason(r.code)} />
              <span className="text-(--ink)">{label(r)}</span>
            </label>
          ))}
        </fieldset>
      )}

      {reason && (
        <label className="block space-y-1 text-sm">
          <span className="text-(--ink-soft)">{needsNote ? "Describe the reason" : "Anything to add? (optional)"}</span>
          <textarea
            value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={3}
            className="w-full rounded-xl border border-(--line) bg-(--surface) p-3 text-(--ink)"
          />
        </label>
      )}

      {booking.payment?.status === "succeeded" && (
        <p className="rounded-xl bg-(--line) px-4 py-3 text-sm text-(--ink)">
          You paid online. The owner will refund your payment.
        </p>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </Modal>
  );
}