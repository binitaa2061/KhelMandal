import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useOptionalAuth } from "../context/AuthContext";
import { addFavourite, fetchFavouriteIds, removeFavourite } from "./favouriteApi";

// One small shared list of saved turf ids, so every heart on the page stays in step.
let state = { userId: null, ids: new Set(), loaded: false, failed: false };
const busy = new Set(); // turfs with a request in flight (stops double taps)
const listeners = new Set();
let version = 0;

function set(next) {
  state = { ...state, ...next };
  version += 1;
  listeners.forEach((l) => l());
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const getVersion = () => version;

async function load(userId) {
  set({ userId, ids: new Set(), loaded: false, failed: false });
  try {
    const { data } = await fetchFavouriteIds();
    if (state.userId !== userId) return; // player changed while loading
    set({ ids: new Set(data.ids || []), loaded: true });
  } catch {
    if (state.userId === userId) set({ loaded: true, failed: true });
  }
}

export function useFavourites() {
  const auth = useOptionalAuth();
  const user = auth?.user;
  const isPlayer = user?.role === "player";
  const userId = isPlayer ? user.id : null;
  useSyncExternalStore(subscribe, getVersion);

  useEffect(() => {
    if (userId && state.userId !== userId) load(userId);
    if (!userId && state.userId) set({ userId: null, ids: new Set(), loaded: false, failed: false });
  }, [userId]);

  // Heart tapped: change it at once, then tell the server. Undo it if the server says no.
  // Returns { ok, saved, message }.
  const toggle = useCallback(async (venueId) => {
    if (busy.has(venueId)) return { ok: false, message: "" };
    busy.add(venueId);
    const wasSaved = state.ids.has(venueId);
    const apply = (saved) => {
      const ids = new Set(state.ids);
      saved ? ids.add(venueId) : ids.delete(venueId);
      set({ ids });
    };
    apply(!wasSaved);
    try {
      await (wasSaved ? removeFavourite(venueId) : addFavourite(venueId));
      return { ok: true, saved: !wasSaved };
    } catch (e) {
      apply(wasSaved);
      return { ok: false, message: e.message || "Could not update your favourites." };
    } finally {
      busy.delete(venueId);
    }
  }, []);

  return {
    isPlayer,
    ready: isPlayer && state.userId === userId && state.loaded,
    has: (id) => state.ids.has(id),
    toggle,
  };
}