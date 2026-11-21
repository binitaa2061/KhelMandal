import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authRequest, ApiError } from "../lib/authApi";
import { clearToken, getDeviceToken, getToken, saveDeviceToken, setToken } from "../lib/storage";

const AuthContext = createContext(null);

export const homePathFor = (role) =>
  role === "player" ? "/player/dashboard" : role === "owner" ? "/owner/dashboard" : "/";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false); // false until we know if a saved login is still valid

  // On page load: if a token is saved, ask the backend who it belongs to.
  useEffect(() => {
    let cancelled = false;
    const token = getToken();
    if (!token) { setReady(true); return; }
    authRequest("/auth/me", { method: "GET", token })
      .then(({ data }) => !cancelled && setUser(data.user))
      .catch((e) => { if (e instanceof ApiError && e.status === 401) clearToken(); })
      .finally(() => !cancelled && setReady(true));
    return () => { cancelled = true; };
  }, []);

  const finishLogin = useCallback((email, data) => {
    setToken(data.token);
    if (data.deviceToken) saveDeviceToken(email, data.deviceToken);
    setUser(data.user);
    return data.user;
  }, []);

  // Step 1 of login. Returns { needsCode: true } on a new device, otherwise { user }.
  const login = useCallback(async (email, password) => {
    const { status, data } = await authRequest("/auth/login", {
      body: { email, password, deviceToken: getDeviceToken(email) },
    });
    if (status === 202) return { needsCode: true };
    return { user: finishLogin(email, data) };
  }, [finishLogin]);

  const verifyDevice = useCallback(async (email, password, code) => {
    const { data } = await authRequest("/auth/login/verify-device", { body: { email, password, code } });
    return finishLogin(email, data);
  }, [finishLogin]);

  const requestSignupCode = useCallback(
    (email) => authRequest("/auth/signup/request-code", { body: { email } }),
    []
  );

  const completeSignup = useCallback(async (payload) => {
    const { data } = await authRequest("/auth/signup/verify", { body: payload });
    return finishLogin(payload.email, data);
  }, [finishLogin]);

  const requestPasswordReset = useCallback(
    (email) => authRequest("/auth/password/request-reset", { body: { email } }),
    []
  );

  // Returns { user } when logged in afterwards, or { message } (e.g. suspended account).
  const resetPassword = useCallback(async (email, code, newPassword) => {
    const { data } = await authRequest("/auth/password/reset", { body: { email, code, newPassword } });
    if (data.token) return { user: finishLogin(email, data) };
    return { message: data.message };
  }, [finishLogin]);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user, ready, login, verifyDevice, requestSignupCode, completeSignup,
      requestPasswordReset, resetPassword, logout,
    }),
    [user, ready, login, verifyDevice, requestSignupCode, completeSignup, requestPasswordReset, resetPassword, logout]
  );
  
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}