import { NavLink, useNavigate } from "react-router";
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
import { useKeyedArt } from "../lib/useKeyedArt";
import { useAuth } from "../context/AuthContext";
import BottomNav from "./BottomNav";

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
  const { logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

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
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-[15px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
            onClick={handleLogout}
          >
            <LogOut size={19} aria-hidden="true" />
            Logout
          </button>
        </nav>

        <SidebarArt />
      </aside>

      <BottomNav role={role} />
    </>
  );
}

export default Sidebar;