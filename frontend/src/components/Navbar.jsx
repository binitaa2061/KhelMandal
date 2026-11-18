import { useState } from "react";
import { Link, NavLink } from "react-router";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/venues", label: "Venues" },
];

function Navbar() {
  const [open, setOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `rounded-full px-4 py-2 font-bold transition ${
      isActive
        ? "bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-200"
        : "text-ink-soft hover:bg-brand-50 hover:text-ink dark:hover:bg-brand-900/50"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b-2 border-line bg-surface/90 backdrop-blur">
      <nav
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3"
        aria-label="Main"
      >
        <Logo />

        {/* Laptop and larger */}
        <div className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={linkClass}
            >
              {link.label}
            </NavLink>
          ))}
        </div>
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          <Link to="/login" className="btn btn-ghost">
            Log in
          </Link>
          <Link to="/signup" className="btn btn-primary">
            Sign up
          </Link>
        </div>

        {/* Phones */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label="Menu"
            className="grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-surface text-lg"
          >
            <span aria-hidden="true">{open ? "✕" : "☰"}</span>
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="mobile-menu"
          className="border-t-2 border-line px-4 pb-4 pt-2 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={linkClass}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-3 flex gap-3">
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="btn btn-ghost flex-1"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              onClick={() => setOpen(false)}
              className="btn btn-primary flex-1"
            >
              Sign up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;