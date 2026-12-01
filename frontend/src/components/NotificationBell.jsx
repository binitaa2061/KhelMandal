import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { NOTIFICATION_STYLES, useNotificationCenter } from "../context/NotificationContext";

// "Just now", "5 min ago", "3 h ago", or the date
function timeAgo(at) {
  const minutes = Math.floor((Date.now() - at) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// Bell in the top bar. Press it to open the list, press it again to close it.
function NotificationBell() {
  const { history, unreadCount, markAllRead, clearAll } = useNotificationCenter();
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState(() => new Set()); // the ones that were unread when the list opened
  const box = useRef(null);

  const toggle = () => {
    if (!open) {
      setFresh(new Set(history.filter((n) => !n.read).map((n) => n.id)));
      markAllRead(); // opening the list counts as reading it
    }
    setOpen((v) => !v);
  };

  // Close with Escape or a click outside
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unreadCount ? `Notifications, ${unreadCount} new` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-surface transition hover:bg-brand-50 dark:hover:bg-brand-900"
      >
        <Bell size={20} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="card absolute right-0 top-12 z-40 w-[min(22rem,calc(100vw-2rem))] overflow-hidden shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-base font-semibold">Notifications</h2>
            {history.length > 0 && (
              <button type="button" onClick={clearAll} className="text-xs font-semibold text-brand-600 dark:text-brand-300">
                Clear all
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-ink-soft">No notifications yet</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {history.map((n) => {
                const { icon: Icon, color } = NOTIFICATION_STYLES[n.type] ?? NOTIFICATION_STYLES.info;
                return (
                  <li key={n.id} className={`flex gap-3 px-4 py-3 ${fresh.has(n.id) ? "bg-brand-50 dark:bg-brand-900" : ""}`}>
                    <Icon size={18} className={`mt-0.5 shrink-0 ${color}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{n.title}</p>
                      {n.message && <p className="text-sm text-ink-soft">{n.message}</p>}
                      <p className="mt-0.5 text-xs text-ink-soft">{timeAgo(n.at)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;