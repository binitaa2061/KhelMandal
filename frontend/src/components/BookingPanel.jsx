import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import BookingFlow from "./BookingFlow";
import { formatRs } from "../lib/format";
import { to12h, venuePrice, venueOpen, venueClose } from "../lib/venueFields";
import { todayInNepal, nowTimeInNepal } from "../lib/dates";
import {
  startOptions, durationOptions, durationLabel, priceFor, toMinutes, toTime, checkStart,
} from "../lib/bookingMath";

// Lets a player pick a start time and length, then opens the booking popups.
export default function BookingPanel({ venue, date, freeRanges, bookedRanges = [], loading, onSlotTaken }) {
  const { user, ready: authReady } = useAuth();
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState("");
  const [open, setOpen] = useState(false);

  const isToday = date === todayInNepal();
  const nowTime = nowTimeInNepal();

  // The player types the start time; we check it against the booked and free times
  const check = useMemo(
    () => checkStart({
      startTime: start, freeRanges, bookedRanges,
      openingTime: venueOpen(venue), closingTime: venueClose(venue), isToday, nowTime,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [start, freeRanges, bookedRanges, venue, isToday]
  );
  const suggestions = useMemo(
    () => startOptions(freeRanges, { isToday, nowTime }).slice(0, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [freeRanges, isToday]
  );
  const durations = useMemo(
    () => (check.ok ? durationOptions(freeRanges, start) : []),
    [check, freeRanges, start]
  );

  // Forget a length that no longer fits
  useEffect(() => { if (duration && !durations.includes(Number(duration))) setDuration(""); }, [durations, duration]);

  const rate = venuePrice(venue);
  const minutes = Number(duration);
  const ready = Boolean(check.ok && minutes > 0 && rate !== null);
  const total = ready ? priceFor(rate, minutes) : 0;
  const end = ready ? toTime(toMinutes(start) + minutes) : "";

  if (!authReady) return <div className="h-10 animate-pulse rounded-xl bg-(--line)" />;
  if (!user) {
    return (
      <Link to="/login" className="btn btn-primary inline-flex">Log in to book this turf</Link>
    );
  }
  if (user.role !== "player") {
    return <p className="text-sm text-(--ink-soft)">Only player accounts can book a turf.</p>;
  }

  return (
    <div className="space-y-4 border-t border-(--line) pt-5">
      <h3 className="text-base font-semibold text-(--ink)">Book a time</h3>

      {loading ? (
        <div className="h-16 animate-pulse rounded-xl bg-(--line)" />
      ) : suggestions.length === 0 ? (
        <p className="text-sm text-(--ink-soft)">No bookable times on this day. Try another date.</p>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="bk-start" className="text-sm font-medium text-(--ink)">Start time</label>
              <input
                id="bk-start" type="time" className="field" value={start}
                aria-invalid={Boolean(start && !check.ok)}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="bk-duration" className="text-sm font-medium text-(--ink)">How long</label>
              <select
                id="bk-duration" className="field" value={duration} disabled={!check.ok}
                onChange={(e) => setDuration(e.target.value)}
              >
                <option value="">{check.ok ? "Select length" : "Enter a start time first"}</option>
                {durations.map((d) => <option key={d} value={d}>{durationLabel(d)}</option>)}
              </select>
            </div>
          </div>
          {start && !check.ok && check.message && (
            <p role="alert" className="text-sm text-red-600">{check.message}</p>
          )}
          {(!start || !check.ok) && (
            <p className="text-sm text-(--ink-soft)">
              Free start times include: {suggestions.map(to12h).join(", ")}
            </p>
          )}
        </div>
      )}

      {ready && (
        <p className="text-sm text-(--ink-soft)">
          {to12h(start)} – {to12h(end)} · <span className="font-semibold text-(--ink)">{formatRs(total)}</span>
          {" "}({formatRs(rate)} per hour)
        </p>
      )}

      <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => setOpen(true)}>
        Book this turf
      </button>

      {open && (
        <BookingFlow
          booking={{
            venue, date, startTime: start, endTime: end, durationMinutes: minutes,
            ratePerHour: rate, total,
          }}
          onClose={() => setOpen(false)}
          onSlotTaken={onSlotTaken}
          onBooked={() => { setStart(""); setDuration(""); onSlotTaken?.(); }}
        />
      )}
    </div>
  );
}