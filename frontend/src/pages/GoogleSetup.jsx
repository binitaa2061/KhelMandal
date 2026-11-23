import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { useAuth, homePathFor } from "../context/AuthContext";
import AuthCard, { Field, FormError } from "../components/AuthCard";
import CountryPhoneInput, { ALL_COUNTRIES } from "../components/CountryPhoneInput";
import useUsernameCheck from "../lib/useUsernameCheck";
import { nameProblem } from "../lib/nameRules";
import { usernameProblem } from "../lib/usernameRules";

// Shown after "Continue with Google" for someone who has no KhelMandal account yet.
export default function GoogleSetup() {
  const { completeGoogleSignup } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  const [role, setRole] = useState("player");
  const [name, setName] = useState(state?.name || "");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState({ country: "NP", national: "" });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [busy, setBusy] = useState(false);
  const usernameCheck = useUsernameCheck(username);

  // Opened directly or refreshed? The Google details are gone, so start again.
  if (!state?.profileToken) return <Navigate to="/signup" replace />;

  const cleanUsername = username.trim().toLowerCase();
  const live = {
    name: name || touched.name ? nameProblem(name) : "",
    username: username || touched.username ? usernameProblem(username) : "",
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

  function readPhone() {
    if (!phone.national.trim()) return { value: undefined };
    const parsed = parsePhoneNumberFromString(phone.national, phone.country);
    if (!parsed || !parsed.isValid()) {
      const c = ALL_COUNTRIES.find((x) => x.code === phone.country);
      return { error: `Enter a valid phone number for ${c?.name || "this country"}` };
    }
    return { value: parsed.number };
  }

  async function submit(e) {
    e.preventDefault();
    setTouched({ name: true, username: true });
    const next = {};
    const nameMsg = nameProblem(name);
    if (nameMsg) next.name = nameMsg;
    const usernameMsg = usernameProblem(username);
    if (usernameMsg) next.username = usernameMsg;
    else if (usernameCheck.available === false) next.username = "This username is already taken.";
    const p = readPhone();
    if (p.error) next.phone = p.error;
    if (Object.keys(next).length) return setErrors(next);

    setBusy(true);
    setErrors({});
    try {
      const user = await completeGoogleSignup({
        profileToken: state.profileToken,
        name: name.trim(),
        username: cleanUsername,
        role,
        phone: p.value,
        rememberMe: state.remember ?? true,
      });
      navigate(homePathFor(user.role), { replace: true });
    } catch (err) {
      setErrors({ [err.field || "form"]: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Almost there"
      subtitle={`You are signing up with Google as ${state.email}. Choose a username and how you will use KhelMandal.`}
      footer={<Link to="/signup" className="font-semibold text-(--ink) underline">Start again</Link>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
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
        <Field label="Full name" htmlFor="name" error={errors.name || live.name}>
          <input id="name" className="field" autoComplete="name" placeholder="Your Full Name" value={name}
            onChange={(e) => edit("name", setName)(e.target.value)} onBlur={() => touch("name")} />
        </Field>
        <Field label="Username" htmlFor="username" error={usernameError} hint={usernameHint}>
          <input id="username" className="field" autoComplete="username" autoCapitalize="none" spellCheck={false}
            placeholder="e.g. bini_01" value={username}
            onChange={(e) => edit("username", setUsername)(e.target.value)} onBlur={() => touch("username")} />
        </Field>
        <Field label="Phone (optional)" htmlFor="phone" error={errors.phone}>
          <CountryPhoneInput country={phone.country} national={phone.national} onChange={setPhone} />
        </Field>
        <FormError>{errors.form}</FormError>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Creating…" : "Create my account"}</button>
      </form>
    </AuthCard>
  );
}