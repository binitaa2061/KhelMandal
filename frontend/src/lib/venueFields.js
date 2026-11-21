export function venuePrice(v) {
  return v.pricePerHour ?? v.price ?? v.hourlyRate ?? null;
}
export function venueOpen(v) {
  return v.openingTime ?? v.opensAt ?? v.openTime ?? null;
}
export function venueClose(v) {
  return v.closingTime ?? v.closesAt ?? v.closeTime ?? null;
}
export function venueAddress(v) {
  if (typeof v.address === "string") return v.address;
  if (v.address && typeof v.address === "object") {
    return [v.address.street, v.address.city].filter(Boolean).join(", ");
  }
  return [v.city, v.location?.address].filter(Boolean).join(", ");
}
// Returns { lat, lng } or null.
export function venueCoords(v) {
  const c = v.location?.coordinates; // GeoJSON: [lng, lat]
  if (Array.isArray(c) && c.length === 2) return { lat: c[1], lng: c[0] };
  const lat = v.latitude ?? v.location?.lat ?? v.coordinates?.lat;
  const lng = v.longitude ?? v.location?.lng ?? v.coordinates?.lng;
  return typeof lat === "number" && typeof lng === "number" ? { lat, lng } : null;
}
// "06:00" -> "6:00 AM"
export function to12h(t) {
  if (!t || typeof t !== "string" || !t.includes(":")) return t || "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
export function rangeText(r) {
  const a = r.start ?? r.startTime ?? r.from;
  const b = r.end ?? r.endTime ?? r.to;
  return `${to12h(a)} – ${to12h(b)}`;
}
export function mapsLink(v) {
  const c = venueCoords(v);
  if (c) return `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${v.name} ${venueAddress(v)}`
  )}`;
}
// Temporary: real uploaded photos come in a later step.
export function samplePhotoName(id = "") {
  let n = 0;
  for (const ch of String(id)) n += ch.charCodeAt(0);
  return `turf-${(n % 4) + 1}`;
}