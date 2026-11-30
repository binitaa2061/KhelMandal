import { useState } from "react";
import { Wallet, Smartphone, Landmark, Banknote, Loader2 } from "lucide-react";
import Modal from "./Modal";

// Cash and bank are shown but cannot be chosen yet
const METHODS = [
  { id: "esewa", label: "eSewa", note: "Pay online with your eSewa wallet", icon: Wallet, enabled: true },
  { id: "khalti", label: "Khalti", note: "Pay online with your Khalti wallet", icon: Smartphone, enabled: true },
  { id: "bank", label: "Bank transfer", note: "Coming soon", icon: Landmark, enabled: false },
  { id: "cash", label: "Pay at turf", note: "Coming soon", icon: Banknote, enabled: false },
];

// Lets the player pick a different way to pay for a booking that is still reserved
export default function ChooseMethodModal({
  title = "Choose another method",
  subtitle = "Pick how you would like to pay for this booking.",
  currentMethod, busy, error, onClose, onPay,
})  {
  const [method, setMethod] = useState("");

  return (
    <Modal
      title={title}
      subtitle={subtitle}
      onClose={onClose}
      locked={busy}
      footer={
        <>
          <button type="button" className="btn btn-outline flex-1" disabled={busy} onClick={onClose}>Go back</button>
          <button type="button" className="btn btn-primary flex-1" disabled={!method || busy} onClick={() => onPay(method)}>
            {busy ? <><Loader2 size={16} className="animate-spin" /> Please wait…</> : "Pay now"}
          </button>
        </>
      }
    >
      <div role="radiogroup" aria-label="Payment method" className="space-y-2">
        {METHODS.map(({ id, label, note, icon: Icon, enabled }) => {
          const selected = method === id;
          return (
            <button
              key={id} type="button" role="radio" aria-checked={selected}
              disabled={!enabled || busy}
              onClick={() => setMethod(id)}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                selected ? "border-transparent bg-(--sidebar) text-white" : "border-(--line) bg-(--surface) text-(--ink)"
              }`}
            >
              <Icon size={20} className="shrink-0" />
              <span className="flex-1">
                <span className="block text-sm font-semibold">{label}</span>
                <span className={`block text-xs ${selected ? "text-white/80" : "text-(--ink-soft)"}`}>
                  {id === currentMethod && enabled ? "Your previous choice" : note}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </Modal>
  );
}