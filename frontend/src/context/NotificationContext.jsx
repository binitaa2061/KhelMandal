import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";


const NotificationContext = createContext(null);
const AUTO_CLOSE_MS = 8000;
const MAX_VISIBLE = 4;

const STYLES = {
  success: { icon: CheckCircle2, color: "text-emerald-600" },
  error: { icon: XCircle, color: "text-red-600" },
  info: { icon: Info, color: "text-(--ink-soft)" },
};

// App notifications (small cards in the corner). Use: const notify = useNotify();
// notify({ type: "success" | "error" | "info", title, message })
export function NotificationProvider({ children }) {
  const [items, setItems] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setItems((list) => list.filter((n) => n.id !== id)), []);

  const notify = useCallback(({ type = "info", title, message = "" }) => {
    const id = nextId.current++;
    setItems((list) => [...list, { id, type, title, message }].slice(-MAX_VISIBLE));
    return id;
  }, []);

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col gap-2 sm:left-auto sm:right-4 sm:w-96"
        aria-live="polite"
      >
        {items.map((n) => <Toast key={n.id} item={n} onClose={dismiss} />)}
      </div>
    </NotificationContext.Provider>
  );
}

function Toast({ item, onClose }) {
  const { icon: Icon, color } = STYLES[item.type] ?? STYLES.info;

  useEffect(() => {
    const timer = setTimeout(() => onClose(item.id), AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [item.id, onClose]);

  return (
    <div role={item.type === "error" ? "alert" : "status"} className="card pointer-events-auto flex items-start gap-3 p-4 shadow-lg">
      <Icon size={20} className={`mt-0.5 shrink-0 ${color}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-(--ink)">{item.title}</p>
        {item.message && <p className="text-sm text-(--ink-soft)">{item.message}</p>}
      </div>
      <button type="button" aria-label="Dismiss notification" className="text-(--ink-soft) hover:text-(--ink)" onClick={() => onClose(item.id)}>
        <X size={16} />
      </button>
    </div>
  );
}

export function useNotify() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotify must be used inside <NotificationProvider>");
  return ctx.notify;
}