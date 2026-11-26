export const BOOKING_WINDOW_DAYS = 14;

export function todayInNepal() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(new Date());
}
export function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const fmt = (dateStr, opts) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(new Date(`${dateStr}T00:00:00Z`));
export const weekdayShort = (d) => fmt(d, { weekday: "short" });
export const monthShort = (d) => fmt(d, { month: "short" });
export const dayOfMonth = (d) => fmt(d, { day: "numeric" });
// Current clock time in Nepal as "HH:MM"
export function nowTimeInNepal() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date());
}