// Browser storage can be blocked (private windows etc.), so every call is guarded.
//  - Login token: "Remember me" ticked  -> localStorage   (stays after the browser closes)
//                 "Remember me" not ticked -> sessionStorage (gone when the browser closes)
//  - Trusted-device tokens always live in localStorage, one per username / email.
const TOKEN_KEY = "km_token";
const DEVICES_KEY = "km_devices";

const area = (name) => { try { return window[name]; } catch { return null; } };
const read = (store, k) => { try { return area(store)?.getItem(k) ?? null; } catch { return null; } };
const write = (store, k, v) => { try { area(store)?.setItem(k, v); } catch { /* ignore */ } };
const remove = (store, k) => { try { area(store)?.removeItem(k); } catch { /* ignore */ } };

export const getToken = () => read("localStorage", TOKEN_KEY) ?? read("sessionStorage", TOKEN_KEY);
export function setToken(token, remember = true) {
  clearToken();
  write(remember ? "localStorage" : "sessionStorage", TOKEN_KEY, token);
}
export function clearToken() {
  remove("localStorage", TOKEN_KEY);
  remove("sessionStorage", TOKEN_KEY);
}

function devices() {
  try { return JSON.parse(read("localStorage", DEVICES_KEY) || "{}"); } catch { return {}; }
}
export const getDeviceToken = (key) => devices()[String(key).trim().toLowerCase()];
export const saveDeviceToken = (key, token) =>
  write("localStorage", DEVICES_KEY, JSON.stringify({ ...devices(), [String(key).trim().toLowerCase()]: token }));