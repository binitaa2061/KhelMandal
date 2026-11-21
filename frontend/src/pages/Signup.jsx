import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { useAuth, homePathFor } from "../context/AuthContext";
import AuthCard, { Field, FormError } from "../components/AuthCard";
import CountryPhoneInput, { ALL_COUNTRIES } from "../components/CountryPhoneInput";
import PasswordInput from "../components/PasswordInput";
import PasswordStrength from "../components/PasswordStrength";
import { passwordProblem } from "../lib/passwordRules";
import CodeInput from "../components/CodeInput";
import useCountdown from "../lib/useCountdown";

export default function Signup() {
  const { requestSignupCode, completeSignup } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState("details"); // details | code
  const [role, setRole] = useState("player");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState({ country: "NP", national: "" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [wait, startWait] = useCountdown();

  const cleanEmail = email.trim().toLowerCase();

  // Phone is optional. Returns { value } (E.164 like +97798...), or { error }.
  function readPhone() {
    if (!phone.national.trim()) return { value: undefined };
    const parsed = parsePhoneNumberFromString(phone.national, phone.country);
    if (!parsed || !parsed.isValid()) {
      const c = ALL_COUNTRIES.find((x) => x.code === phone.country);
      return { error: `Enter a valid phone number for ${c?.name || "this country"}` };
    }
    return { value: parsed.number };
  }

  async function sendCode(e) {
    e?.preventDefault();
    const next = {};
    if (!name.trim()) next.name = "Please enter your name";
    if (!cleanEmail) next.email = "Please enter your email";
    const problem = passwordProblem(password, { email: cleanEmail, name });
    if (problem) next.password = problem;
    else if (password !== confirm) next.confirm = "Passwords do not match";
    const p = readPhone();
    if (p.error) next.phone = p.error;
    if (Object.keys(next).length) return setErrors(next);

    setBusy(true);
    setErrors({});
    try {
      await requestSignupCode(cleanEmail);
      setStep("code");
      setCode("");
      startWait(60);
    } catch (err) {
      setErrors({ [err.field || "form"]: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function createAccount(e) {
    e.preventDefault();
    if (code.length !== 6) return setErrors({ code: "Enter the 6-digit code from your email" });
    setBusy(true);
    setErrors({});
    try {
      const user = await completeSignup({
        email: cleanEmail,
        code,
        name: name.trim(),
        password,
        role,
        phone: readPhone().value,
      });
      navigate(homePathFor(user.role), { replace: true });
    } catch (err) {
      // A problem with the details (not the code) sends the person back to fix them.
      if (err.field === "email" || err.field === "phone" || err.field === "password" || (!err.field && err.status === 400 && !/code/i.test(err.message))) {
        setStep("details");
        setErrors({ [err.field || "form"]: err.message });
      } else {
        setErrors({ [err.field || "code"]: err.message });
      }
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setErrors({});
    try {
      await requestSignupCode(cleanEmail);
      startWait(60);
    } catch (err) {
      setErrors({ code: err.message });
    } finally {
      setBusy(false);
    }
  }

  const footer = (
    <>Already have an account? <Link to="/login" className="font-semibold text-(--ink) underline">Log in</Link></>
  );

  if (step === "code") {
    return (
      <AuthCard title="Check your email" subtitle={`We sent a 6-digit code to ${cleanEmail}. It expires in 10 minutes.`} footer={footer}>
        <form onSubmit={createAccount} className="space-y-4" noValidate>
          <Field label="Verification code" htmlFor="code" error={errors.code}>
            <CodeInput value={code} onChange={setCode} />
          </Field>
          <FormError>{errors.form}</FormError>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        </form>
        <div className="flex items-center justify-between text-sm">
          <button type="button" className="text-(--ink-soft) underline" onClick={() => { setStep("details"); setErrors({}); }}>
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
    <AuthCard title="Create your account" subtitle="Join KhelMandal to find and book turfs." footer={footer}>
      <form onSubmit={sendCode} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="I am a">
          {[["player", "Player"], ["owner", "Turf owner"]].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={role === value}
              onClick={() => setRole(value)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                role === value ? "border-transparent bg-(--sidebar) text-white" : "border-(--line) text-(--ink)"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <Field label="Full name" htmlFor="name" error={errors.name}>
          <input id="name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <input id="email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Phone (optional)" htmlFor="phone" error={errors.phone}>
          <CountryPhoneInput country={phone.country} national={phone.national} onChange={setPhone} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput id="password" autoComplete="new-password" value={password} onChange={setPassword} />
          <PasswordStrength password={password} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}>
          <PasswordInput id="confirm" autoComplete="new-password" value={confirm} onChange={setConfirm} />
        </Field>

        <FormError>{errors.form}</FormError>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Sending code…" : "Send verification code"}</button>
      </form>
    </AuthCard>
  );
}