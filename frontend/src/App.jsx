import { useEffect, useState } from "react";
import { apiRequest } from "./lib/api";

function App() {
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
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4">
          <h1 className="text-2xl font-bold text-emerald-700">KhelMandal</h1>
          <p className="text-sm text-slate-500">
            Discover and book futsal venues
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <section className="max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Server status</h2>
          <div className="mt-3 flex items-center gap-3">
            <span className={`h-3 w-3 rounded-full ${dotColor}`} />
            <p className="text-sm">
              {status.state === "loading" ? "Checking the server..." : status.message}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;