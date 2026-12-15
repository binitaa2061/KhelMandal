import { authRequest } from "./authApi";
import { getToken } from "./storage";

// Numbers and today's games for the owner dashboard home.
export const fetchOwnerSummary = () =>
  authRequest("/bookings/owner/summary", { method: "GET", token: getToken() });


// Bookings at the owner's turfs.
export const fetchOwnerBookings = ({ view = "all", page = 1, limit = 8 } = {}) => {
  const q = new URLSearchParams({ view, page: String(page), limit: String(limit) });
  return authRequest(`/bookings/my-venues?${q}`, { method: "GET", token: getToken() });
};

// The player paid cash at the turf.
export const markCashPaid = (bookingId) =>
  authRequest(`/bookings/${bookingId}/cash-paid`, { method: "PATCH", token: getToken() });