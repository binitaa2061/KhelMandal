import { authRequest } from "./authApi";
import { getToken } from "./storage";

// Ids of every turf this player has saved.
export const fetchFavouriteIds = () =>
  authRequest("/favourites/ids", { method: "GET", token: getToken() });

// The saved turfs themselves (newest first).
export const fetchFavouriteVenues = () =>
  authRequest("/favourites", { method: "GET", token: getToken() });

export const addFavourite = (venueId) =>
  authRequest(`/favourites/${venueId}`, { method: "POST", token: getToken() });

export const removeFavourite = (venueId) =>
  authRequest(`/favourites/${venueId}`, { method: "DELETE", token: getToken() });