import { authRequest } from "./authApi";
import { getToken } from "./storage";

// Creates the booking and holds the slot (the backend works out the price).
export const createBooking = (details) =>
  authRequest("/bookings", { body: details, token: getToken() });

// Asks the backend to start the online payment for a held booking.
export const startPayment = (bookingId, method) =>
  authRequest(`/payments/bookings/${bookingId}/start`, { body: { method }, token: getToken() });

// What the backend recorded for one payment (this also re-checks it with the gateway).
export const getPayment = (paymentId) =>
  authRequest(`/payments/${paymentId}`, { method: "GET", token: getToken() });

// Stops a payment the player did not complete (the backend checks with the gateway first).
export const cancelPayment = (paymentId) =>
  authRequest(`/payments/${paymentId}/cancel`, { body: {}, token: getToken() });

// The player's own bookings with their payment details.
// view: active | upcoming | awaiting | history | completed | cancelled | refunded
export const fetchMyBookings = ({ view = "", page = 1, limit = 8 } = {}) => {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (view) q.set("view", view);
  return authRequest(`/bookings/mine?${q}`, { method: "GET", token: getToken() });
};

// The reasons a player can pick when cancelling a booking.
export const fetchCancellationReasons = () =>
  authRequest("/bookings/cancellation-reasons", { method: "GET", token: getToken() });

// Cancels a confirmed booking (allowed until 1 hour 30 minutes before the start).
export const cancelMyBooking = (bookingId, { reason, note }) =>
  authRequest(`/bookings/${bookingId}/cancel`, { method: "PATCH", body: { reason, note }, token: getToken() });


// The player's next confirmed bookings and reserved ones still waiting for payment (for the dashboard).
export const fetchUpcomingBookings = () =>
  authRequest("/bookings/upcoming", { method: "GET", token: getToken() });