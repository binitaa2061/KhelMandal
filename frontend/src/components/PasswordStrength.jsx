import { Check, Circle } from "lucide-react";
import { passwordChecks, strengthLevel } from "../lib/passwordRules";

const LABELS = ["", "Weak", "Fair", "Good", "Strong"];
const COLORS = ["", "bg-red-500", "bg-amber-500", "bg-brand-500", "bg-brand-600"];

// Strength bar + live checklist shown under a "new password" box.
export default function PasswordStrength({ password }) {
  if (!password) return null;
  const level = strengthLevel(password);
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= level ? COLORS[level] : "bg-(--line)"}`} />
          ))}
        </div>
        <span className="w-12 text-right text-xs font-medium text-(--ink-soft)">{LABELS[level]}</span>
      </div>
      <ul className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
        {passwordChecks(password).map((c) => (
          <li key={c.id} className={`flex items-center gap-1.5 ${c.ok ? "text-(--ink)" : "text-(--ink-soft)"}`}>
            {c.ok ? <Check size={13} /> : <Circle size={11} />}
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}