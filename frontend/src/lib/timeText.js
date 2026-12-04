// Minutes as words: 90 -> "1 hour 30 minutes", 4838 -> "3 days 8 hours"
export function durationText(totalMinutes) {
  const m = Math.max(0, Math.round(totalMinutes));
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  if (m < 60) return plural(m, "minute");
  if (m < 1440) {
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${plural(h, "hour")} ${plural(r, "minute")}` : plural(h, "hour");
  }
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return h ? `${plural(d, "day")} ${plural(h, "hour")}` : plural(d, "day");
}