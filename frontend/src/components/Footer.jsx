import { useEffect, useState } from "react";
import Logo from "./Logo";
import { apiRequest } from "../lib/api";

function ApiStatus() {
  const [status, setStatus] = useState({ state: "loading", message: "" });

  useEffect(() => {
    let cancelled = false;

    apiRequest("/health")
      .then((data) => {
        if (!cancelled) setStatus({ state: "ok", message: data.message });
      })
      .catch((error) => {
        if (!cancelled) setStatus({ state: "error", message: error.message });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const dotColor = {
    loading: "bg-amber-400",
    ok: "bg-green-500",
    error: "bg-red-500",
  }[status.state];

  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-ink-soft"
      role="status"
    >
      <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
      {status.state === "loading" ? "Checking the server..." : status.message}
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center">
        <div>
          <Logo size={36} className="text-brand-700 dark:text-brand-200" />
          <p className="mt-2 text-sm text-ink-soft">
            Find a turf. Pick a time. Play.
          </p>
        </div>
        <ApiStatus />
      </div>
      <p className="border-t border-line py-4 text-center text-xs text-ink-soft">
        © {new Date().getFullYear()} KhelMandal · A student portfolio project
      </p>
    </footer>
  );
}

export default Footer;