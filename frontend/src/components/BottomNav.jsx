import { useEffect } from "react";
import { NavLink } from "react-router";
import { CalendarDays, Heart, Home, User } from "lucide-react";

// Player tabs, in this order
const playerTabs = [
  { to: "/player/dashboard", label: "Home", icon: Home },
  { to: "/player/bookings", label: "My Bookings", icon: CalendarDays },
  { to: "/player/favourites", label: "Favourite", icon: Heart },
  { to: "/player/profile", label: "Profile", icon: User },
];

// Curved bar fixed at the bottom of the screen. Phones and tablets only (hidden from lg up).
function BottomNav({ role }) {
  const tabs = role === "player" ? playerTabs : [];

  // Leaves room at the bottom of the page so the bar never covers the content (see index.css)
  useEffect(() => {
    if (!tabs.length) return undefined;
    document.body.classList.add("has-bottom-nav");
    return () => document.body.classList.remove("has-bottom-nav");
  }, [tabs.length]);

  if (!tabs.length) return null;

  return (
    <nav aria-label="Main tabs" className="fixed inset-x-3 bottom-3 z-20 lg:hidden">
      <ul className="flex items-center justify-around rounded-[1.75rem] bg-gradient-to-r from-brand-800 to-brand-600 px-2 pb-3 pt-3.5 shadow-lg shadow-black/30">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to.endsWith("dashboard")}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 text-[11px] font-medium transition ${
                  isActive ? "text-white" : "text-white/70 hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={22} aria-hidden="true" />
                  <span>{label}</span>
                  <span
                    aria-hidden="true"
                    className={`h-1 w-5 rounded-full transition ${isActive ? "bg-volt-400" : "bg-transparent"}`}
                  />
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default BottomNav;