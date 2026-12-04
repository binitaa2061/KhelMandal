import { Link, useNavigate, useOutletContext } from "react-router";
import { ArrowLeft, Menu, User } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";

// Use greeting + subtitle on dashboards, or title for inner pages (adds a back arrow)
function Topbar({ greeting, subtitle, title }) {
  const { role, openSidebar } = useOutletContext();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 -mx-4 mb-5 flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 shadow-sm sm:-mx-8 sm:px-8">
      <div className="flex items-center gap-3">
        {/* Phones and tablets: the sidebar opens from this 3-bar button */}
        <button
          type="button"
          onClick={openSidebar}
          aria-label="Open menu"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface"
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
        {role === "player" && <NotificationBell />}
        {/* Desktop only: on phones the profile is in the sidebar and the bottom bar */}
        <Link
          to={`/${role}/profile`}
          aria-label="My profile"
          className="hidden h-10 w-10 place-items-center rounded-full bg-brand-600 text-white transition hover:bg-brand-500 lg:grid"
        >
          <User size={20} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}

export default Topbar;