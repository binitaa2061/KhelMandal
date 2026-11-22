import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth, homePathFor } from "../context/AuthContext";
import AuthCard, { Field, FormError } from "../components/AuthCard";
import PasswordInput from "../components/PasswordInput";
import CodeInput from "../components/CodeInput";
import GoogleButton from "../components/GoogleButton";
import OrDivider from "../components/OrDivider";
import useCountdown from "../lib/useCountdown";
import { maskEmail } from "../lib/emailRules";

export default function Login() {
  const { user, login, verifyDevice, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState("password"); // password | code
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [codeEmail, setCodeEmail] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [wait, startWait] = useCountdown();

  const cleanId = identifier.trim().toLowerCase();

  // Already logged in? Go to the right dashboard.
  if (user && !busy) return <Navigate to={homePathFor(user.role)} replace />;

  // Send people back to the page they wanted, but only if it fits their role.
  function finish(u) {
    const from = location.state?.from;
    const ok = from && from.startsWith(`/${u.role}/`);
    navigate(ok ? from : homePathFor(u.role), { replace: true });
  }

  async function submitPassword(e) {
    e?.preventDefault();
    const next = {};
    if (!cleanId) next.identifier = "Username is required.";
    if (!password) next.password = "Password is required.";
    if (Object.keys(next).length) return setErrors(next);

    setBusy(true);
    setErrors({});
    try {
      const result = await login(cleanId, password, remember);
      if (result.needsCode) {
        setCodeEmail(result.email || "");
        setStep("code");
        setCode("");
        startWait(60);
      } else {
        finish(result.user);
      }
    } catch (err) {
      setErrors({ [err.field || "form"]: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle(credential) {
    setBusy(true);
    setErrors({});
    try {
      const result = await loginWithGoogle(credential, remember);
      if (result.needsProfile) {
        navigate("/signup/google", {
          state: { profileToken: result.profileToken, email: result.email, name: result.name, remember },
        });
      } else {
        finish(result.user);
      }
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(e) {
    e.preventDefault();
    if (code.length !== 6) return setErrors({ code: "Enter the 6-digit code from your email" });
    setBusy(true);
    setErrors({});
    try {
      finish(await verifyDevice(cleanId, password, code, remember));
    } catch (err) {
      setErrors({ [err.field || "code"]: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setErrors({});
    try {
      await login(cleanId, password, remember); // asks the server to email a fresh code
      startWait(60);
    } catch (err) {
      setErrors({ code: err.message });
    } finally {
      setBusy(false);
    }
  }

  const footer = (
    <>New to KhelMandal? <Link to="/signup" className="font-semibold text-(--ink) underline">Create an account</Link></>
  );

  if (step === "code") {
    return (
      <AuthCard
        title="Verify this device"
        subtitle={`This looks like a new device. We emailed a 6-digit code to ${codeEmail ? maskEmail(codeEmail) : "your email"}.`}
        footer={footer}
      >
        <form onSubmit={submitCode} className="space-y-4" noValidate>
          <Field label="Verification code" htmlFor="code" error={errors.code}>
            <CodeInput value={code} onChange={setCode} />
          </Field>
          <FormError>{errors.form}</FormError>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Verifying…" : "Verify and log in"}</button>
        </form>
        <div className="flex items-center justify-between text-sm">
          <button type="button" className="text-(--ink-soft) underline" onClick={() => { setStep("password"); setErrors({}); }}>
            Back
          </button>
          <button type="button" className="font-semibold text-(--ink) underline disabled:opacity-50 disabled:no-underline" disabled={busy || wait > 0} onClick={resend}>
            {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Welcome back" subtitle="Log in to find and book turfs." footer={footer}>
      <form onSubmit={submitPassword} className="space-y-4" noValidate>
        <Field label="Username" htmlFor="identifier" error={errors.identifier}>
          <input id="identifier" className="field" autoComplete="username" autoCapitalize="none" spellCheck={false}
            value={identifier} onChange={(e) => { setIdentifier(e.target.value); setErrors((x) => ({ ...x, identifier: undefined })); }} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput id="password" autoComplete="current-password" value={password}
            onChange={(v) => { setPassword(v); setErrors((x) => ({ ...x, password: undefined })); }} />
        </Field>
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-(--ink)">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 accent-(--sidebar)" />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-(--ink-soft) underline">Forgot password?</Link>
        </div>
        <FormError>{errors.form}</FormError>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
    <OrDivider />
    <GoogleButton onCredential={handleGoogle} />
    </AuthCard>
  );
}