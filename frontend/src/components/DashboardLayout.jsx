import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";
import Sidebar from "./Sidebar";

// Sidebar + page area. Only <main> scrolls, so the sidebar never drags the page with it.
// The sidebar stays hidden until the 3-bar button opens it. When it opens it pushes the page
// aside, so nothing of the page is covered: on desktop the page makes room for it, and on a
// phone the page slides to the right.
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

      <div
        className={`relative h-full transition-[transform,padding] duration-300 ${
          open ? "translate-x-60 lg:translate-x-0 lg:pl-60" : ""
        }`}
      >
        <main ref={mainRef} className="h-full overflow-y-auto overscroll-contain px-4 sm:px-8">
          <Outlet context={{ role, openSidebar: () => setOpen((o) => !o) }} />
        </main>

        {/* Phones: tapping the pushed page closes the sidebar */}
        {open && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 z-30 cursor-default lg:hidden"
          />
        )}
      </div>
    </div>
  );
}

export default DashboardLayout;