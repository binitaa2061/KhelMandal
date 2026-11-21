// localStorage can be blocked (private windows etc.), so every call is guarded.
const TOKEN_KEY = "km_token";
const DEVICES_KEY = "km_devices"; // { "email": "deviceToken" } one trusted-device token per account

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
const remove = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

export const getToken = () => read(TOKEN_KEY);
export const setToken = (t) => write(TOKEN_KEY, t);
export const clearToken = () => remove(TOKEN_KEY);

function devices() {
  try { return JSON.parse(read(DEVICES_KEY) || "{}"); } catch { return {}; }
}
export const getDeviceToken = (email) => devices()[email.toLowerCase()];
export const saveDeviceToken = (email, token) =>
  write(DEVICES_KEY, JSON.stringify({ ...devices(), [email.toLowerCase()]: token }));