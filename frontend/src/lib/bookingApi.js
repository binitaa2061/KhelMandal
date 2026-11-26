import { authRequest } from "./authApi";
import { getToken } from "./storage";

// Creates the booking and holds the slot (the backend works out the price).
export const createBooking = (details) =>
  authRequest("/bookings", { body: details, token: getToken() });

// Asks the backend to start the online payment for a held booking.
export const startPayment = (bookingId, method) =>
  authRequest(`/payments/bookings/${bookingId}/start`, { body: { method }, token: getToken() });