import { Link, useNavigate } from "react-router";
import { ChevronRight, LogOut, Settings } from "lucide-react";
import Topbar from "../../components/Topbar";
import { useAuth } from "../../context/AuthContext";

// One line of the details list; nothing is shown when the player has no value for it
function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:gap-4">
      <dt className="text-sm text-ink-soft sm:w-40">{label}</dt>
      <dd className="break-words font-medium">{value}</dd>
    </div>
  );
}

function PlayerProfile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "";

  return (
    <>
      <Topbar title="Profile" />

      <div className="mx-auto max-w-2xl space-y-5 pb-10">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-brand-600 text-2xl font-semibold text-white"
            >
              {(user?.name || "P").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold">{user?.name}</h2>
              <p className="text-sm text-ink-soft">Player</p>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-line border-t border-line">
            <Row label="Full name" value={user?.name} />
            <Row label="Username" value={user?.username} />
            <Row label="Email" value={user?.email} />
            <Row label="Mobile number" value={user?.phone} />
            <Row label="Member since" value={memberSince} />
          </dl>
        </section>

        {/* On phones there is no sidebar, so Settings is reached from here */}
        <Link
          to="/player/settings"
          className="card flex items-center gap-3 p-4 font-medium transition hover:border-brand-400 lg:hidden"
        >
          <Settings size={20} aria-hidden="true" className="text-brand-600 dark:text-brand-300" />
          <span className="flex-1">Settings</span>
          <ChevronRight size={18} aria-hidden="true" className="text-ink-soft" />
        </Link>
        
        <button type="button" onClick={handleLogout} className="btn btn-outline w-full sm:w-auto">
          <LogOut size={18} aria-hidden="true" /> Log out
        </button>
      </div>
    </>
  );
}

export default PlayerProfile;