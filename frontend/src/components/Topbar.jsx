import { useNavigate, useOutletContext } from "react-router";
import { ArrowLeft, ChevronDown, Menu } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import { photo } from "../lib/photos";

// Use greeting + subtitle on dashboards, or title for inner pages (adds a back arrow)
function Topbar({ greeting, subtitle, title }) {
  const { role, openSidebar } = useOutletContext();
  const navigate = useNavigate();
  const avatar = photo(`avatar-${role}`);

  return (
    <header className="sticky top-0 z-20 -mx-4 flex items-center justify-between gap-4 bg-page/90 px-4 py-5 backdrop-blur sm:-mx-8 sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={openSidebar}
          aria-label="Open menu"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface lg:hidden"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        {title && (
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-brand-100 dark:hover:bg-brand-900"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
        )}

        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">
            {title || greeting}
          </h1>
          {subtitle && <p className="text-sm text-ink-soft">{subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle />
        <button
          type="button"
          aria-label="Account menu"
          className="flex items-center gap-1"
        >
          <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-brand-600 font-semibold text-white">
            {avatar ? (
              <img src={avatar} alt="" className="h-full w-full object-cover" />
            ) : (
              role.charAt(0).toUpperCase()
            )}
          </span>
          <ChevronDown size={16} aria-hidden="true" className="text-ink-soft" />
        </button>
      </div>
    </header>
  );
}

export default Topbar;