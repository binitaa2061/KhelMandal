import { useEffect, useRef } from "react";

// A popup card. Bottom sheet on phones, centred card on larger screens.
// `locked` stops Escape from closing it (e.g. while a request is running).
export default function Modal({ title, subtitle, onClose, locked = false, children, footer }) {
  const panel = useRef(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => { if (e.key === "Escape" && !locked) onClose?.(); };
    document.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [locked, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="card flex max-h-[90dvh] w-full max-w-md flex-col outline-none"
      >
        <header className="space-y-1 px-5 pt-5 sm:px-6 sm:pt-6">
          <h2 className="text-xl font-semibold text-(--ink)">{title}</h2>
          {subtitle && <p className="text-sm text-(--ink-soft)">{subtitle}</p>}
        </header>
        <div className="space-y-4 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>
        {footer && (
          <footer className="flex flex-col-reverse gap-2 border-t border-(--line) px-5 py-4 sm:flex-row sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}