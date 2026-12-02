import { useEffect } from "react";
import { NavLink, useNavigate } from "react-router";
import {
  CalendarDays,
  CircleHelp,
  History,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  Store,
  Wallet,
} from "lucide-react";
import Logo from "./Logo";
import BottomNav from "./BottomNav";
import { photo } from "../lib/photos";
import { useKeyedArt } from "../lib/useKeyedArt";
import { useAuth } from "../context/AuthContext";

// Profile and Logout are not in this list: they sit at the bottom of the sidebar
const menus = {
  player: [
    { to: "/player/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/player/turfs", label: "Explore Turfs", icon: Search },
    { to: "/player/bookings", label: "My Bookings", icon: CalendarDays },
    { to: "/player/history", label: "History", icon: History },
    { to: "/player/settings", label: "Settings", icon: Settings },
    { to: "/player/help", label: "Help", icon: CircleHelp },
  ],
  owner: [
    { to: "/owner/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/owner/venues", label: "My Venues", icon: Store },
    { to: "/owner/bookings", label: "Bookings", icon: CalendarDays },
    { to: "/owner/earnings", label: "Earnings", icon: Wallet },
    { to: "/owner/settings", label: "Settings", icon: Settings },
  ],
};

// Decorative picture in the bottom-left corner (src/assets/photos/sidebar-avatar.*).
// It is a separate file from the profile picture, so each can be changed on its own.
function SidebarArt() {
  const art = useKeyedArt(photo("sidebar-avatar"));
  if (!art) return null;

  return (
    <img
      src={art}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 w-64 select-none opacity-70"
    />
  );
}

function Sidebar({ role, open, onClose }) {
  const items = menus[role] || [];
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };
  
  // The sidebar is hidden on every screen size until the 3-bar button opens it; Escape closes it
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-4 py-2.5 text-[15px] font-medium transition ${
      isActive
        ? "bg-brand-500 text-white"
        : "text-white/80 hover:bg-white/10 hover:text-white"
    }`;

  const profileClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2 transition ${
      isActive ? "bg-white/15" : "hover:bg-white/10"
    }`;

  return (
    <>
    
      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col overflow-hidden bg-sidebar text-white shadow-xl transition-transform ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex shrink-0 justify-center px-4 pb-5 pt-6 text-white">
          <Logo stacked size={60} onDark />
        </div>

        <nav className="relative z-10 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-2" aria-label="Main">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={onClose} className={linkClass}>
              <Icon size={19} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <SidebarArt />

        {/* Bottom of the sidebar: who is logged in, and Logout */}
        <div className="relative z-10 shrink-0 space-y-1 border-t border-white/10 bg-sidebar/90 px-3 py-3 backdrop-blur">
          <NavLink to={`/${role}/profile`} onClick={onClose} className={profileClass} aria-label="My profile">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-semibold text-white"
            >
              {(user?.name || "?").charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white">{user?.name}</span>
              <span className="block text-xs text-white/60">View profile</span>
            </span>
          </NavLink>
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-[15px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
            onClick={handleLogout}
          >
            <LogOut size={19} aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      <BottomNav role={role} />
    </>
  );
}

export default Sidebar;