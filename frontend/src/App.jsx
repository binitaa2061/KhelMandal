import { Navigate, Route, Routes } from "react-router";
import { CalendarDays, Compass, Settings, Store, User, Heart, CircleHelp } from "lucide-react";
import Layout from "./components/Layout";
import DashboardLayout from "./components/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import Home from "./pages/Home";
import About from "./pages/About";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import VenuesPublic from "./pages/VenuesPublic";
import VenueDetail from "./pages/VenueDetail";
import ComingSoon from "./pages/ComingSoon";
import DashboardPlaceholder from "./pages/DashboardPlaceholder";
import PlayerDashboard from "./pages/player/PlayerDashboard";
import ExploreTurfs from "./pages/player/ExploreTurfs";
import BookingHistory from "./pages/player/BookingHistory";
import OwnerDashboard from "./pages/owner/OwnerDashboard";
import EarningAnalytics from "./pages/owner/EarningAnalytics";
import ForgotPassword from "./pages/ForgotPassword";
import GoogleSetup from "./pages/GoogleSetup";
import { NotificationProvider } from "./context/NotificationContext";
import PaymentResult from "./pages/player/PaymentResult";
import MyBookings from "./pages/player/MyBookings";
import PlayerProfile from "./pages/player/PlayerProfile";

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Routes>
          {/* Public pages */}
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="signup" element={<Signup />} />
          <Route path="signup/google" element={<GoogleSetup />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="venues" element={<VenuesPublic />} />
          <Route path="venues/:id" element={<VenueDetail backTo="/venues" />} />
          <Route path="about" element={<About />} />
          <Route
            path="*"
            element={<ComingSoon icon={Compass} title="Page not found" text="That page does not exist." />}
          />
        </Route>

        {/* Player area */}
        <Route
          path="player"
          element={
            <ProtectedRoute role="player">
              <DashboardLayout role="player" />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<PlayerDashboard />} />
          <Route path="turfs" element={<ExploreTurfs />} />
          <Route path="turfs/:id" element={<VenueDetail backTo="/player/turfs" />} />
          <Route
            path="bookings"
            element={<MyBookings />}
          />
          <Route path="history" element={<BookingHistory />} />
          <Route path="payment/result" element={<PaymentResult />} />
          <Route path="profile" element={<PlayerProfile />} />
          <Route
            path="favourites"
            element={<DashboardPlaceholder icon={Heart} title="Favourite Turfs" text="Your favourite turfs will appear here." />}
          />
          <Route
            path="settings"
            element={<DashboardPlaceholder icon={Settings} title="Settings" text="Your settings will appear here." />}
          />
          <Route
            path="help"
            element={<DashboardPlaceholder icon={CircleHelp} title="Help" text="Help and support will appear here." />}
          />
        </Route>
        

        {/* Owner area */}
        <Route
          path="owner"
          element={
            <ProtectedRoute role="owner">
              <DashboardLayout role="owner" />
            </ProtectedRoute>
          }
        >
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
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;