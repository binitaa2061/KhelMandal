import { authRequest } from "./authApi";
import { getToken } from "./storage";

// Numbers and today's games for the owner dashboard home.
export const fetchOwnerSummary = () =>
  authRequest("/bookings/owner/summary", { method: "GET", token: getToken() });