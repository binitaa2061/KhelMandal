import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth, homePathFor } from "../context/AuthContext";
import AuthCard, { Field, FormError } from "../components/AuthCard";
import PasswordInput from "../components/PasswordInput";
import CodeInput from "../components/CodeInput";
import useCountdown from "../lib/useCountdown";

export default function Login() {
  const { user, login, verifyDevice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState("password"); // password | code
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [wait, startWait] = useCountdown();

  const cleanEmail = email.trim().toLowerCase();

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
    if (!cleanEmail) next.email = "Please enter your email";
    if (!password) next.password = "Please enter your password";
    if (Object.keys(next).length) return setErrors(next);

    setBusy(true);
    setErrors({});
    try {
      const result = await login(cleanEmail, password);
      if (result.needsCode) {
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

  async function submitCode(e) {
    e.preventDefault();
    if (code.length !== 6) return setErrors({ code: "Enter the 6-digit code from your email" });
    setBusy(true);
    setErrors({});
    try {
      finish(await verifyDevice(cleanEmail, password, code));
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
      await login(cleanEmail, password); // asks the server to email a fresh code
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
      <AuthCard title="Verify this device" subtitle={`This looks like a new device. We emailed a 6-digit code to ${cleanEmail}.`} footer={footer}>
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
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input id="email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput id="password" autoComplete="current-password" value={password} onChange={setPassword} />
            <div className="text-right">
              <Link to="/forgot-password" className="text-sm text-(--ink-soft) underline">Forgot password?</Link>
            </div>
        </Field>
        <FormError>{errors.form}</FormError>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
    </AuthCard>
  );
}