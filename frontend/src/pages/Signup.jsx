import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { useAuth, homePathFor } from "../context/AuthContext";
import AuthCard, { Field, FormError } from "../components/AuthCard";
import CountryPhoneInput, { ALL_COUNTRIES } from "../components/CountryPhoneInput";
import PasswordInput from "../components/PasswordInput";
import PasswordStrength from "../components/PasswordStrength";
import CodeInput from "../components/CodeInput";
import GoogleButton from "../components/GoogleButton";
import OrDivider from "../components/OrDivider";
import useCountdown from "../lib/useCountdown";
import useUsernameCheck from "../lib/useUsernameCheck";
import { passwordProblem } from "../lib/passwordRules";
import { nameProblem } from "../lib/nameRules";
import { emailProblem } from "../lib/emailRules";
import { usernameProblem } from "../lib/usernameRules";

export default function Signup() {
  const { requestSignupCode, completeSignup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState("details"); // details | code
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState(searchParams.get("role") === "owner" ? "owner" : "player");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState({ country: "NP", national: "" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [busy, setBusy] = useState(false);
  const [wait, startWait] = useCountdown();
  const usernameCheck = useUsernameCheck(username);

  const cleanEmail = email.trim().toLowerCase();
  const cleanUsername = username.trim().toLowerCase();

  // Messages shown under a box while typing (or after leaving an empty box).
  const live = {
    name: name || touched.name ? nameProblem(name) : "",
    username: username || touched.username ? usernameProblem(username) : "",
    email: email || touched.email ? emailProblem(email) : "",
  };
  const touch = (key) => setTouched((t) => ({ ...t, [key]: true }));
  const edit = (key, setter) => (value) => {
    setter(value);
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  let usernameError = errors.username || live.username;
  let usernameHint = "";
  if (!usernameError && cleanUsername) {
    if (usernameCheck.available === false) usernameError = "This username is already taken.";
    else if (usernameCheck.available === true) usernameHint = "Username is available.";
    else if (usernameCheck.checking) usernameHint = "Checking…";
  }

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

  // Switching between Player and Turf owner starts the form again, so nothing typed
  // for one role carries over to the other.
  function chooseRole(value) {
    if (value === role) return;
    setRole(value);
    setName("");
    setUsername("");
    setEmail("");
    setPhone({ country: "NP", national: "" });
    setPassword("");
    setConfirm("");
    setCode("");
    setErrors({});
    setTouched({});
  }

  async function sendCode(e) {
    e?.preventDefault();
    setTouched({ name: true, username: true, email: true });
    const next = {};
    const nameMsg = nameProblem(name);
    if (nameMsg) next.name = nameMsg;
    const usernameMsg = usernameProblem(username);
    if (usernameMsg) next.username = usernameMsg;
    else if (usernameCheck.available === false) next.username = "This username is already taken.";
    const emailMsg = emailProblem(cleanEmail);
    if (emailMsg) next.email = emailMsg;
    const problem = passwordProblem(password, { email: cleanEmail, name, username: cleanUsername });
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
        username: cleanUsername,
        password,
        role,
        phone: readPhone().value,
      });
      navigate(homePathFor(user.role), { replace: true });
    } catch (err) {
      // A problem with the details (not the code) sends the person back to fix them.
      if (["email", "phone", "password", "name", "username"].includes(err.field) ||
          (!err.field && err.status === 400 && !/code/i.test(err.message))) {
        setStep("details");
        setErrors({ [err.field || "form"]: err.message });
      } else {
        setErrors({ [err.field || "code"]: err.message });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle(credential) {
    setBusy(true);
    setErrors({});
    try {
      const result = await loginWithGoogle(credential, true);
      if (result.needsProfile) {
        navigate("/signup/google", {
          state: { profileToken: result.profileToken, email: result.email, name: result.name, remember: true },
        });
      } else {
        navigate(homePathFor(result.user.role), { replace: true });
      }
    } catch (err) {
      setErrors({ form: err.message });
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
              onClick={() => chooseRole(value)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                role === value ? "border-transparent bg-(--sidebar) text-white" : "border-(--line) text-(--ink)"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <Field label="Full name" htmlFor="name" error={errors.name || live.name}>
          <input id="name" className="field" autoComplete="name" placeholder="e.g Riya Shree" value={name}
            onChange={(e) => edit("name", setName)(e.target.value)} onBlur={() => touch("name")} />
        </Field>
        <Field label="Username" htmlFor="username" error={usernameError} hint={usernameHint}>
          <input id="username" className="field" autoComplete="username" autoCapitalize="none" spellCheck={false}
            placeholder="e.g rishr_01" value={username}
            onChange={(e) => edit("username", setUsername)(e.target.value)} onBlur={() => touch("username")} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email || live.email}>
          <input id="email" className="field" type="email" autoComplete="email" placeholder="e.g riysh@example.com" value={email}
            onChange={(e) => edit("email", setEmail)(e.target.value)} onBlur={() => touch("email")} />
        </Field>
        <Field label="Phone (optional)" htmlFor="phone" error={errors.phone}>
          <CountryPhoneInput country={phone.country} national={phone.national} onChange={setPhone} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput id="password" autoComplete="new-password" placeholder="Create a strong password" value={password} onChange={setPassword} />
          <PasswordStrength password={password} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm}>
          <PasswordInput id="confirm" autoComplete="new-password" placeholder="Re-enter your password" value={confirm} onChange={setConfirm} />
        </Field>

        <FormError>{errors.form}</FormError>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Sending code…" : "Send verification code"}</button>
      </form>
    <OrDivider />
    <GoogleButton onCredential={handleGoogle} text="signup_with" />
    </AuthCard>
  );
}