// One box for the 6-digit emailed code. Numbers only.
export default function CodeInput({ value, onChange, id = "code" }) {
  return (
    <input
      id={id}
      className="field text-center text-xl tracking-[0.5em]"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="••••••"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
    />
  );
}