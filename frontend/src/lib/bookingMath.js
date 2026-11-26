// Helpers for choosing a start time and length inside the free ranges.
// Rules match the backend: 60 to 240 minutes, in steps of 30.
export const MIN_MINUTES = 60;
export const MAX_MINUTES = 240;
export const STEP_MINUTES = 30;

export const toMinutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

const rangeStart = (r) => r.startTime ?? r.start;
const rangeEnd = (r) => r.endTime ?? r.end;

// Start times that still leave room for at least one hour.
// For today, times that already passed are left out.
export function startOptions(freeRanges, { isToday = false, nowTime = "00:00" } = {}) {
  const out = new Set();
  for (const r of freeRanges) {
    const s = toMinutes(rangeStart(r));
    const e = toMinutes(rangeEnd(r));
    for (let m = s; m + MIN_MINUTES <= e; m += STEP_MINUTES) {
      const t = toTime(m);
      if (isToday && t <= nowTime) continue;
      out.add(t);
    }
  }
  return [...out].sort();
}

// Lengths (in minutes) that fit from this start time
export function durationOptions(freeRanges, startTime) {
  if (!startTime) return [];
  const s = toMinutes(startTime);
  const range = freeRanges.find((r) => toMinutes(rangeStart(r)) <= s && s < toMinutes(rangeEnd(r)));
  if (!range) return [];
  const room = Math.min(MAX_MINUTES, toMinutes(rangeEnd(range)) - s);
  const list = [];
  for (let d = MIN_MINUTES; d <= room; d += STEP_MINUTES) list.push(d);
  return list;
}

export const durationLabel = (m) => {
  const h = m / 60;
  return `${h} ${h === 1 ? "hour" : "hours"}`;
};

// Display only: the backend always works out the real price itself
export const priceFor = (ratePerHour, minutes) =>
  Math.round(Number(ratePerHour) * (minutes / 60) * 100) / 100;