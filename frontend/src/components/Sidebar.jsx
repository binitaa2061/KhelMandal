import { NavLink } from "react-router";
import {
  CalendarDays,
  History,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  User,
} from "lucide-react";
import Logo, { LogoMark } from "./Logo";

const items = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/venues", label: "Explore Turfs", icon: Search },
  { to: "/bookings", label: "My Bookings", icon: CalendarDays },
  { to: "/history", label: "History", icon: History },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
];

function Sidebar({ open, onClose }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-4 py-2.5 text-[15px] font-medium transition ${
      isActive
        ? "bg-brand-500 text-white"
        : "text-white/80 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-hidden bg-sidebar text-white transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex justify-center px-4 pb-4 pt-6 text-white">
          <Logo stacked size={56} />
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Main">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={onClose} className={linkClass}>
              <Icon size={19} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-[15px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={19} aria-hidden="true" />
            Logout
          </button>
        </nav>

        <LogoMark
          size={150}
          className="pointer-events-none absolute -bottom-6 -left-4 text-white opacity-[0.07]"
        />
      </aside>
    </>
  );
}

export default Sidebar;