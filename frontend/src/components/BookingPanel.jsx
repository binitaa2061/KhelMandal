import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import BookingFlow from "./BookingFlow";
import { formatRs } from "../lib/format";
import { to12h, venuePrice } from "../lib/venueFields";
import { todayInNepal, nowTimeInNepal } from "../lib/dates";
import {
  startOptions, durationOptions, durationLabel, priceFor, toMinutes, toTime,
} from "../lib/bookingMath";

// Lets a player pick a start time and length, then opens the booking popups.
export default function BookingPanel({ venue, date, freeRanges, loading, onSlotTaken }) {
  const { user, ready: authReady } = useAuth();
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState("");
  const [open, setOpen] = useState(false);

  const starts = useMemo(
    () => startOptions(freeRanges, { isToday: date === todayInNepal(), nowTime: nowTimeInNepal() }),
    [freeRanges, date]
  );
  const durations = useMemo(() => durationOptions(freeRanges, start), [freeRanges, start]);

  // Forget choices that no longer exist (another date, or the times changed)
  useEffect(() => { if (start && !starts.includes(start)) setStart(""); }, [starts, start]);
  useEffect(() => { if (duration && !durations.includes(Number(duration))) setDuration(""); }, [durations, duration]);

  const rate = venuePrice(venue);
  const minutes = Number(duration);
  const ready = start && minutes && rate !== null;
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
      ) : starts.length === 0 ? (
        <p className="text-sm text-(--ink-soft)">No bookable times on this day. Try another date.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="bk-start" className="text-sm font-medium text-(--ink)">Start time</label>
            <select id="bk-start" className="field" value={start} onChange={(e) => setStart(e.target.value)}>
              <option value="">Select start time</option>
              {starts.map((t) => <option key={t} value={t}>{to12h(t)}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bk-duration" className="text-sm font-medium text-(--ink)">How long</label>
            <select
              id="bk-duration" className="field" value={duration} disabled={!start}
              onChange={(e) => setDuration(e.target.value)}
            >
              <option value="">{start ? "Select length" : "Choose a start time first"}</option>
              {durations.map((d) => <option key={d} value={d}>{durationLabel(d)}</option>)}
            </select>
          </div>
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
        />
      )}
    </div>
  );
}