import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Menu } from "lucide-react";
import Sidebar from "./Sidebar";
import ThemeToggle from "./ThemeToggle";

function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen">
      <Sidebar open={open} onClose={() => setOpen(false)} />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-line bg-page/90 px-4 py-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface lg:hidden"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <div>
              {/* Sample name for the design preview. It will come from the logged-in user later. */}
              <p className="font-display text-xl font-semibold leading-tight sm:text-2xl">
                Hello, Biraj! <span aria-hidden="true">👋</span>
              </p>
              <p className="text-sm text-ink-soft">Ready to play?</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div
              className="grid h-10 w-10 place-items-center rounded-full bg-brand-600 font-semibold text-white"
              aria-label="Your profile"
            >
              B
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;