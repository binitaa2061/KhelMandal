import { NavLink } from "react-router";
import {
  CalendarDays,
  History,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  Store,
  User,
  Wallet,
} from "lucide-react";
import Logo from "./Logo";
import { photo } from "../lib/photos";

const menus = {
  player: [
    { to: "/player/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/player/turfs", label: "Explore Turfs", icon: Search },
    { to: "/player/bookings", label: "My Bookings", icon: CalendarDays },
    { to: "/player/history", label: "History", icon: History },
    { to: "/player/profile", label: "Profile", icon: User },
    { to: "/player/settings", label: "Settings", icon: Settings },
  ],
  owner: [
    { to: "/owner/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/owner/venues", label: "My Venues", icon: Store },
    { to: "/owner/bookings", label: "Bookings", icon: CalendarDays },
    { to: "/owner/earnings", label: "Earnings", icon: Wallet },
    { to: "/owner/profile", label: "Profile", icon: User },
    { to: "/owner/settings", label: "Settings", icon: Settings },
  ],
};

// Bottom-left card. Its picture is a separate file (src/assets/photos/sidebar-avatar.*),
// so changing the real profile picture later does not affect it.
function SidebarProfile({ role }) {
  const picture = photo("sidebar-avatar");

  // Sample text. The real name will come from the logged-in user later.
  const name = role === "owner" ? "Futsal Owner" : "Biraj";
  const label = role === "owner" ? "Turf Owner" : "Player";

  return (
    <div className="m-3 flex items-center gap-3 rounded-xl bg-white/10 p-3">
      <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-600">
        {picture ? (
          <img src={picture} alt="" className="h-full w-full object-cover" />
        ) : (
          <User size={22} aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs text-white/70">{label}</p>
      </div>
    </div>
  );
}

function Sidebar({ role, open, onClose }) {
  const items = menus[role] || [];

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
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col overflow-hidden bg-sidebar text-white transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex justify-center px-4 pb-5 pt-6 text-white">
          <Logo stacked size={60} onDark />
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

        <SidebarProfile role={role} />
      </aside>
    </>
  );
}

export default Sidebar;