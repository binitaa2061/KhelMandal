import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";
import Sidebar from "./Sidebar";

// Sidebar + page area. Only <main> scrolls, so the sidebar never drags the page with it.
function DashboardLayout({ role }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="h-dvh overflow-hidden">
      <Sidebar role={role} open={open} onClose={() => setOpen(false)} />

      <div className="h-full lg:pl-60">
        <main ref={mainRef} className="h-full overflow-y-auto overscroll-contain px-4 sm:px-8">
          <Outlet context={{ role, openSidebar: () => setOpen(true) }} />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;