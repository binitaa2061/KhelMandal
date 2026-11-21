import { Navigate, Route, Routes } from "react-router";
import {
  CalendarDays,
  Compass,
  LogIn,
  Settings,
  Store,
  User,
  UserPlus,
  // Wallet,
} from "lucide-react";
import Layout from "./components/Layout";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import ComingSoon from "./pages/ComingSoon";
import DashboardPlaceholder from "./pages/DashboardPlaceholder";
import PlayerDashboard from "./pages/player/PlayerDashboard";
import BookingHistory from "./pages/player/BookingHistory";
import OwnerDashboard from "./pages/owner/OwnerDashboard";
import EarningAnalytics from "./pages/owner/EarningAnalytics";
import VenuesPublic from "./pages/VenuesPublic";
import VenueDetail from "./pages/VenueDetail";
import About from "./pages/About";
import ExploreTurfs from "./pages/player/ExploreTurfs";

function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route
          path="login"
          element={<ComingSoon icon={LogIn} title="Log in" text="The login screen is coming in the next steps." />}
        />
        <Route
          path="signup"
          element={<ComingSoon icon={UserPlus} title="Sign up" text="The signup screen is coming in the next steps." />}
        />
        <Route path="venues" 
        element={<VenuesPublic />} />
        <Route path="venues/:id" 
        element={<VenueDetail backTo="/venues" />} />
        <Route path="about" 
        element={<About />} />
        
        <Route
          path="*"
          element={<ComingSoon icon={Compass} title="Page not found" text="That page does not exist." />}
        />
      </Route>

      {/* Player area */}
      <Route path="player" element={<DashboardLayout role="player" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<PlayerDashboard />} />
        
        <Route path="turfs" 
        element={<ExploreTurfs />} />
        <Route path="turfs/:id" 
        element={<VenueDetail backTo="/player/turfs" />} />
        
        <Route
          path="bookings"
          element={<DashboardPlaceholder icon={CalendarDays} title="My Bookings" text="Your bookings will appear here." />}
        />
        <Route path="history" element={<BookingHistory />} />
        <Route
          path="profile"
          element={<DashboardPlaceholder icon={User} title="Profile" text="Your profile will appear here." />}
        />
        <Route
          path="settings"
          element={<DashboardPlaceholder icon={Settings} title="Settings" text="Your settings will appear here." />}
        />
      </Route>

      {/* Owner area */}
      <Route path="owner" element={<DashboardLayout role="owner" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<OwnerDashboard />} />
        <Route
          path="venues"
          element={<DashboardPlaceholder icon={Store} title="My Venues" text="Your venues will appear here." />}
        />
        <Route
          path="bookings"
          element={<DashboardPlaceholder icon={CalendarDays} title="Bookings" text="Bookings at your venues will appear here." />}
        />
        <Route path="earnings" element={<EarningAnalytics />} />
        <Route
          path="profile"
          element={<DashboardPlaceholder icon={User} title="Profile" text="Your profile will appear here." />}
        />
        <Route
          path="settings"
          element={<DashboardPlaceholder icon={Settings} title="Settings" text="Your settings will appear here." />}
        />
      </Route>
    </Routes>
  );
}

export default App;