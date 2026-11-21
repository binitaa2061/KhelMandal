const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function getJson(path, signal) {
  const res = await fetch(`${API}${path}`, { signal });
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON body */ }
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
  return data;
}

export function fetchVenues(params, signal) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) q.set(k, v);
  });
  return getJson(`/venues?${q}`, signal);
}
export const fetchVenue = (id, signal) => getJson(`/venues/${id}`, signal);
export const fetchAvailability = (id, date, signal) =>
  getJson(`/venues/${id}/availability?date=${date}`, signal);