import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import Sidebar from "./Sidebar";

// Sidebar + page area. Each page renders its own <Topbar /> at the top.
function DashboardLayout({ role }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen">
      <Sidebar role={role} open={open} onClose={() => setOpen(false)} />

      <div className="lg:pl-60">
        <main className="px-4 sm:px-8">
          <Outlet context={{ role, openSidebar: () => setOpen(true) }} />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;