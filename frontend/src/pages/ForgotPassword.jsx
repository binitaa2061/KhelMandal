import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth, homePathFor } from "../context/AuthContext";
import AuthCard, { Field, FormError } from "../components/AuthCard";
import PasswordInput from "../components/PasswordInput";
import PasswordStrength from "../components/PasswordStrength";
import CodeInput from "../components/CodeInput";
import useCountdown from "../lib/useCountdown";
import { passwordProblem } from "../lib/passwordRules";
import { emailProblem } from "../lib/emailRules";

// Three steps: 1) email  2) emailed code  3) new password (only after the code is accepted)
export default function ForgotPassword() {
  const { requestPasswordReset, verifyResetCode, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState("email"); // email | code | password | done
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [resetToken, setResetToken] = useState("");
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
    const problem = emailProblem(cleanEmail);
    if (problem) return setErrors({ email: problem });
    setBusy(true);
    setErrors({});
    try {
      await requestPasswordReset(cleanEmail);
      setStep("code");
      setCode("");
      startWait(60);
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
      setResetToken(await verifyResetCode(cleanEmail, code));
      setStep("password");
    } catch (err) {
      setErrors({ code: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function submitPassword(e) {
    e.preventDefault();
    const next = {};
    const problem = passwordProblem(password, { email: cleanEmail });
    if (problem) next.newPassword = problem;
    else if (password !== confirm) next.confirm = "Passwords do not match";
    if (Object.keys(next).length) return setErrors(next);

    setBusy(true);
    setErrors({});
    try {
      const result = await resetPassword(cleanEmail, resetToken, password);
      if (result.user) navigate(homePathFor(result.user.role), { replace: true });
      else { setDoneMessage(result.message); setStep("done"); }
    } catch (err) {
      if (err.field === "resetToken" || err.status === 401) {
        // The 10-minute window ended: start over from the code step.
        setResetToken("");
        setStep("code");
        setCode("");
        setErrors({ code: err.message });
      } else {
        setErrors({ [err.field || "form"]: err.message });
      }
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

  if (step === "password") {
    return (
      <AuthCard title="Choose a new password" subtitle="Your code was accepted. Set a strong new password." footer={footer}>
        <form onSubmit={submitPassword} className="space-y-4" noValidate>
          <Field label="New password" htmlFor="password" error={errors.newPassword}>
            <PasswordInput id="password" autoComplete="new-password" placeholder="Create a strong password" value={password} onChange={setPassword} />
            <PasswordStrength password={password} />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm" error={errors.confirm}>
            <PasswordInput id="confirm" autoComplete="new-password" placeholder="Re-enter your password" value={confirm} onChange={setConfirm} />
          </Field>
          <FormError>{errors.form}</FormError>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Update password"}</button>
        </form>
      </AuthCard>
    );
  }

  if (step === "code") {
    return (
      <AuthCard
        title="Enter the code"
        subtitle={`If an account exists for ${cleanEmail}, we sent a 6-digit code. It expires in 10 minutes.`}
        footer={footer}
      >
        <form onSubmit={submitCode} className="space-y-4" noValidate>
          <Field label="Verification code" htmlFor="code" error={errors.code}>
            <CodeInput value={code} onChange={setCode} />
          </Field>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Checking…" : "Verify code"}</button>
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
    <AuthCard title="Forgot your password?" subtitle="Enter your email and we will send you a code." footer={footer}>
      <form onSubmit={sendCode} className="space-y-4" noValidate>
        <Field label="Email" htmlFor="email" error={errors.email || (email ? emailProblem(email) : "")}>
          <input id="email" className="field" type="email" autoComplete="email" placeholder="e.g riysh@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setErrors({}); }} />
        </Field>
        <FormError>{errors.form}</FormError>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Send code"}</button>
      </form>
    </AuthCard>
  );
}