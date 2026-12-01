import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { useOptionalAuth } from "./AuthContext";

const NotificationContext = createContext(null);
const AUTO_CLOSE_MS = 8000;
const MAX_VISIBLE = 4;
const MAX_HISTORY = 30; // the bell keeps the latest notifications only

const STYLES = {
  success: { icon: CheckCircle2, color: "text-emerald-600" },
  error: { icon: XCircle, color: "text-red-600" },
  info: { icon: Info, color: "text-(--ink-soft)" },
};
export const NOTIFICATION_STYLES = STYLES;

// The bell's list is saved in this browser, separately for each player
const storageKey = (userId) => `km_notifications_${userId}`;
const loadHistory = (userId) => {
  try {
    const list = JSON.parse(window.localStorage.getItem(storageKey(userId)) || "[]");
    return Array.isArray(list) ? list.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
};
const saveHistory = (userId, list) => {
  try { window.localStorage.setItem(storageKey(userId), JSON.stringify(list)); } catch { /* ignore */ }
};

// App notifications: small cards in the corner, and a saved list for the bell.
// Use: const notify = useNotify();   notify({ type: "success" | "error" | "info", title, message })
export function NotificationProvider({ children }) {
  const auth = useOptionalAuth();
  const userId = auth?.user?.id ?? auth?.user?._id ?? null;

  const [items, setItems] = useState([]); // cards on screen
  const [history, setHistory] = useState([]); // the bell's list, newest first
  const nextId = useRef(1);
  const loadedFor = useRef(null); // whose list is in `history` right now

  // Load the list of whoever is logged in (an empty list when nobody is)
  useEffect(() => {
    loadedFor.current = userId;
    setHistory(userId ? loadHistory(userId) : []);
  }, [userId]);

  // Save changes (only after the right person's list has been loaded)
  useEffect(() => {
    if (userId && loadedFor.current === userId) saveHistory(userId, history);
  }, [userId, history]);

  const dismiss = useCallback((id) => setItems((list) => list.filter((n) => n.id !== id)), []);

  const notify = useCallback(({ type = "info", title, message = "" }) => {
    const id = nextId.current++;
    setItems((list) => [...list, { id, type, title, message }].slice(-MAX_VISIBLE));
    const entry = { id: `${Date.now()}-${id}`, type, title, message, at: Date.now(), read: false };
    setHistory((list) => [entry, ...list].slice(0, MAX_HISTORY));
    return id;
  }, []);

  const markAllRead = useCallback(
    () => setHistory((list) => (list.some((n) => !n.read) ? list.map((n) => ({ ...n, read: true })) : list)),
    []
  );
  const clearAll = useCallback(() => setHistory([]), []);

  const unreadCount = history.filter((n) => !n.read).length;
  const value = useMemo(
    () => ({ notify, dismiss, history, unreadCount, markAllRead, clearAll }),
    [notify, dismiss, history, unreadCount, markAllRead, clearAll]
  );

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

// For the bell: the saved list and its actions
export function useNotificationCenter() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotificationCenter must be used inside <NotificationProvider>");
  const { history, unreadCount, markAllRead, clearAll } = ctx;
  return { history, unreadCount, markAllRead, clearAll };
}