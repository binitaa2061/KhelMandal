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