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

  // Saves the login. The trusted-device token is stored under the username AND the email,
  // so logging in either way is recognised on this browser.
  const finishLogin = useCallback((identifier, data, remember, deviceToken) => {
    setToken(data.token, remember);
    const device = data.deviceToken || deviceToken;
    if (device) {
      new Set([identifier, data.user.email, data.user.username].filter(Boolean)).forEach((key) =>
        saveDeviceToken(key, device)
      );
    }
    setUser(data.user);
    return data.user;
  }, []);

  // Step 1 of login (identifier = username, or email for older accounts).
  // Returns { needsCode: true, email } on a new device, otherwise { user }.
  const login = useCallback(async (identifier, password, remember) => {
    const deviceToken = getDeviceToken(identifier);
    const { status, data } = await authRequest("/auth/login", {
      body: { identifier, password, deviceToken, rememberMe: remember },
    });
    if (status === 202) return { needsCode: true, email: data.email };
    return { user: finishLogin(identifier, data, remember, deviceToken) };
  }, [finishLogin]);

  const verifyDevice = useCallback(async (identifier, password, code, remember) => {
    const { data } = await authRequest("/auth/login/verify-device", {
      body: { identifier, password, code, rememberMe: remember },
    });
    return finishLogin(identifier, data, remember);
  }, [finishLogin]);

  const requestSignupCode = useCallback(
    (email) => authRequest("/auth/signup/request-code", { body: { email } }),
    []
  );

  const completeSignup = useCallback(async (payload) => {
    const { data } = await authRequest("/auth/signup/verify", { body: payload });
    return finishLogin(payload.email, data, true);
  }, [finishLogin]);

  const requestPasswordReset = useCallback(
    (email) => authRequest("/auth/password/request-reset", { body: { email } }),
    []
  );

  // Step 2 of "forgot password": returns a short-lived resetToken if the code is right.
  const verifyResetCode = useCallback(async (email, code) => {
    const { data } = await authRequest("/auth/password/verify-code", { body: { email, code } });
    return data.resetToken;
  }, []);

  // Step 3: returns { user } when logged in afterwards, or { message } (e.g. suspended account).
  const resetPassword = useCallback(async (email, resetToken, newPassword) => {
    const { data } = await authRequest("/auth/password/reset", { body: { resetToken, newPassword } });
    if (data.token) return { user: finishLogin(email, data, true) };
    return { message: data.message };
  }, [finishLogin]);

  // "Continue with Google". Returns { user } for a known account, or
  // { needsProfile: true, profileToken, email, name } when the person must choose a username first.
  const loginWithGoogle = useCallback(async (credential, remember) => {
    const { status, data } = await authRequest("/auth/google", { body: { credential, rememberMe: remember } });
    if (status === 202) {
      return { needsProfile: true, profileToken: data.profileToken, email: data.email, name: data.name };
    }
    return { user: finishLogin(data.user.email, data, remember) };
  }, [finishLogin]);

  const completeGoogleSignup = useCallback(async (payload) => {
    const { data } = await authRequest("/auth/google/complete", { body: payload });
    return finishLogin(data.user.email, data, payload.rememberMe);
  }, [finishLogin]);
  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user, ready, login, verifyDevice, requestSignupCode, completeSignup,
      requestPasswordReset, verifyResetCode, resetPassword, logout,
      loginWithGoogle, completeGoogleSignup
    }),
    [user, ready, login, verifyDevice, requestSignupCode, completeSignup, requestPasswordReset, verifyResetCode, resetPassword, logout, loginWithGoogle, completeGoogleSignup]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

// Same as useAuth, but gives null (instead of an error) when there is no <AuthProvider>
export function useOptionalAuth() {
  return useContext(AuthContext);
}