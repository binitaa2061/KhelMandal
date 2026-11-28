import { to12h } from "./venueFields";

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

// Checks a start time the player typed.
// Returns { ok: true } or { ok: false, message } with a message to show under the box.
export function checkStart({
  startTime, freeRanges, bookedRanges = [], openingTime, closingTime, isToday = false, nowTime = "00:00",
}) {
  if (!startTime) return { ok: false, message: "" };
  const s = toMinutes(startTime);

  if (isToday && startTime <= nowTime) {
    return { ok: false, message: "That time has already passed. Please choose a later time." };
  }
  if (openingTime && closingTime) {
    const open = toMinutes(openingTime);
    const close = toMinutes(closingTime);
    if (s < open || s >= close) {
      return { ok: false, message: `This turf is open from ${to12h(openingTime)} to ${to12h(closingTime)}.` };
    }
    if (s + MIN_MINUTES > close) {
      return { ok: false, message: "Not enough time before closing. A booking needs at least 1 hour." };
    }
  }
  const taken = bookedRanges.find((r) => toMinutes(rangeStart(r)) <= s && s < toMinutes(rangeEnd(r)));
  if (taken) {
    return {
      ok: false,
      message: taken.status === "reserved"
        ? "This slot is reserved. Check again if the slot becomes free."
        : "This slot is already booked. Please choose another time.",
    };
  }
  const free = freeRanges.find((r) => toMinutes(rangeStart(r)) <= s && s < toMinutes(rangeEnd(r)));
  if (!free) {
    // Not inside a free range and not booked: a gap shorter than the minimum booking
    const nextBooked = bookedRanges
      .map((r) => toMinutes(rangeStart(r)))
      .filter((b) => b > s)
      .sort((a, b) => a - b)[0];
    return {
      ok: false,
      message: nextBooked !== undefined
        ? `Only ${nextBooked - s} minutes are free from this time. A booking needs at least 1 hour.`
        : "This time is not available. A booking needs at least 1 hour of free time.",
    };
  }
  const room = toMinutes(rangeEnd(free)) - s;
  if (room < MIN_MINUTES) {
    return { ok: false, message: `Only ${room} minutes are free from this time. A booking needs at least 1 hour.` };
  }
  return { ok: true };
}