import { Routes, Route } from "react-router";
import {
  CalendarDays,
  Compass,
  History,
  LogIn,
  Search,
  Settings,
  User,
  UserPlus,
} from "lucide-react";
import Layout from "./components/Layout";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import ComingSoon from "./pages/ComingSoon";

function App() {
  return (
    <Routes>
      {/* Public pages: top bar */}
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route
          path="login"
          element={
            <ComingSoon
              icon={LogIn}
              title="Log in"
              text="The login screen is coming in the next steps."
            />
          }
        />
        <Route
          path="signup"
          element={
            <ComingSoon
              icon={UserPlus}
              title="Sign up"
              text="The signup screen is coming in the next steps."
            />
          }
        />
        <Route
          path="*"
          element={
            <ComingSoon
              icon={Compass}
              title="Page not found"
              text="That page does not exist. Let's get you back on the pitch."
            />
          }
        />
      </Route>

      {/* Logged-in pages: sidebar */}
      <Route element={<DashboardLayout />}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route
          path="venues"
          element={
            <ComingSoon
              icon={Search}
              title="Explore Turfs"
              text="Turf search and booking are coming in the next steps."
            />
          }
        />
        <Route
          path="bookings"
          element={
            <ComingSoon
              icon={CalendarDays}
              title="My Bookings"
              text="Your bookings will appear here."
            />
          }
        />
        <Route
          path="history"
          element={
            <ComingSoon
              icon={History}
              title="History"
              text="Your booking history will appear here."
            />
          }
        />
        <Route
          path="profile"
          element={
            <ComingSoon
              icon={User}
              title="Profile"
              text="Your profile will appear here."
            />
          }
        />
        <Route
          path="settings"
          element={
            <ComingSoon
              icon={Settings}
              title="Settings"
              text="Your settings will appear here."
            />
          }
        />
      </Route>
    </Routes>
  );
}

export default App;