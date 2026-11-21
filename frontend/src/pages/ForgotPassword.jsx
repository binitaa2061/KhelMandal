import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth, homePathFor } from "../context/AuthContext";
import AuthCard, { Field, FormError } from "../components/AuthCard";
import PasswordInput from "../components/PasswordInput";
import PasswordStrength from "../components/PasswordStrength";
import CodeInput from "../components/CodeInput";
import useCountdown from "../lib/useCountdown";
import { passwordProblem } from "../lib/passwordRules";

export default function ForgotPassword() {
  const { requestPasswordReset, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState("email"); // email | reset | done
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [doneMessage, setDoneMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, startWait] = useCountdown();

  const cleanEmail = email.trim().toLowerCase();
  const footer = <Link to="/login" className="font-semibold text-(--ink) underline">Back to log in</Link>;

  async function sendCode(e) {
    e?.preventDefault();
    if (!cleanEmail) return setErrors({ email: "Please enter your email" });
    setBusy(true);
    setErrors({});
    try {
      await requestPasswordReset(cleanEmail);
      setStep("reset");
      startWait(60);
    } catch (err) {
      setErrors({ [err.field || "form"]: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function submitReset(e) {
    e.preventDefault();
    const next = {};
    if (code.length !== 6) next.code = "Enter the 6-digit code from your email";
    const problem = passwordProblem(password, { email: cleanEmail });
    if (problem) next.newPassword = problem;
    else if (password !== confirm) next.confirm = "Passwords do not match";
    if (Object.keys(next).length) return setErrors(next);

    setBusy(true);
    setErrors({});
    try {
      const result = await resetPassword(cleanEmail, code, password);
      if (result.user) navigate(homePathFor(result.user.role), { replace: true });
      else { setDoneMessage(result.message); setStep("done"); }
    } catch (err) {
      const field = err.field === "newPassword" ? "newPassword" : err.field === "code" || !err.field ? "code" : "form";
      setErrors({ [field]: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setErrors({});
    try {
      await requestPasswordReset(cleanEmail);
      startWait(60);
    } catch (err) {
      setErrors({ code: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (step === "done") {
    return (
      <AuthCard title="Password updated" footer={footer}>
        <p className="text-sm text-(--ink-soft)">{doneMessage}</p>
      </AuthCard>
    );
  }

  if (step === "reset") {
    return (
      <AuthCard
        title="Choose a new password"
        subtitle={`If an account exists for ${cleanEmail}, we sent a 6-digit code. It expires in 10 minutes.`}
        footer={footer}
      >
        <form onSubmit={submitReset} className="space-y-4" noValidate>
          <Field label="Verification code" htmlFor="code" error={errors.code}>
            <CodeInput value={code} onChange={setCode} />
          </Field>
          <Field label="New password" htmlFor="password" error={errors.newPassword}>
            <PasswordInput id="password" autoComplete="new-password" value={password} onChange={setPassword} />
            <PasswordStrength password={password} />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm" error={errors.confirm}>
            <PasswordInput id="confirm" autoComplete="new-password" value={confirm} onChange={setConfirm} />
          </Field>
          <FormError>{errors.form}</FormError>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Update password"}</button>
        </form>
        <div className="flex items-center justify-between text-sm">
          <button type="button" className="text-(--ink-soft) underline" onClick={() => { setStep("email"); setErrors({}); }}>
            Change email
          </button>
          <button type="button" className="font-semibold text-(--ink) underline disabled:opacity-50 disabled:no-underline" disabled={busy || wait > 0} onClick={resend}>
            {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Forgot your password?" subtitle="Enter your email and we will send you a code to set a new one." footer={footer}>
      <form onSubmit={sendCode} className="space-y-4" noValidate>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input id="email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <FormError>{errors.form}</FormError>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Send reset code"}</button>
      </form>
    </AuthCard>
  );
}