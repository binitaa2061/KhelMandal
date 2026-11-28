import { useEffect, useMemo, useState } from "react";
import { fetchAvailability } from "../lib/venueApi";
import { rangeText } from "../lib/venueFields";
import {
  todayInNepal, addDays, weekdayShort, monthShort, dayOfMonth, BOOKING_WINDOW_DAYS,
} from "../lib/dates";

export default function AvailabilityPicker({ venueId, refreshKey = 0, onData }) {
  const today = useMemo(() => todayInNepal(), []);
  const days = useMemo(
    () => Array.from({ length: BOOKING_WINDOW_DAYS + 1 }, (_, i) => addDays(today, i)),
    [today]
  );
  const [date, setDate] = useState(today);
  const [state, setState] = useState({ key: "", data: null, error: "" });
  const key = `${venueId}|${date}|${refreshKey}`;

  useEffect(() => {
    const ctrl = new AbortController();
    fetchAvailability(venueId, date, ctrl.signal)
      .then((data) => setState({ key, data, error: "" }))
      .catch((e) => e.name !== "AbortError" && setState({ key, data: null, error: e.message }));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = state.key !== key;
  const free = state.data?.freeRanges ?? [];
  const booked = state.data?.bookedRanges ?? [];
  // Tell the booking form which day is chosen and which times are free
  useEffect(() => {
    onData?.({
      date,
      freeRanges: state.data?.freeRanges ?? [],
      bookedRanges: state.data?.bookedRanges ?? [],
      loading,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, state, loading]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {days.map((d) => (
          <button
            key={d}
            onClick={() => setDate(d)}
            className={`flex w-16 shrink-0 flex-col items-center rounded-xl border px-2 py-2 text-xs transition ${
              d === date
                ? "border-transparent bg-(--sidebar) text-white"
                : "border-(--line) bg-(--surface) text-(--ink)"
            }`}
          >
            <span>{weekdayShort(d)}</span>
            <span className="text-lg font-semibold">{dayOfMonth(d)}</span>
            <span>{monthShort(d)}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-20 animate-pulse rounded-xl bg-(--line)" />
      ) : state.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h4 className="mb-2 text-sm font-semibold text-(--ink)">Free times</h4>
            {free.length === 0 ? (
              <p className="text-sm text-(--ink-soft)">Fully booked.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {free.map((r, i) => (
                  <span key={i} className="rounded-full bg-brand-500/15 px-3 py-1 text-xs font-medium text-(--ink)">{rangeText(r)}</span>
                ))}
              </div>
            )}
          </div>
          <div>
            <h4 className="mb-2 text-sm font-semibold text-(--ink)">Already booked</h4>
            {booked.length === 0 ? (
              <p className="text-sm text-(--ink-soft)">Nothing booked yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {booked.map((r, i) => (
                  <span key={i} className="rounded-full bg-(--line) px-3 py-1 text-xs font-medium text-(--ink-soft)">
                    {rangeText(r)} · {r.status === "reserved" ? "Reserved" : "Booked"}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}