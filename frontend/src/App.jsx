import { Routes, Route } from "react-router";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import ComingSoon from "./pages/ComingSoon";

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route
          path="venues"
          element={
            <ComingSoon
              emoji="🏟️"
              title="Venues"
              text="Venue search and booking are coming in the next steps."
            />
          }
        />
        <Route
          path="login"
          element={
            <ComingSoon
              emoji="🔑"
              title="Log in"
              text="The login screen is coming in the next steps."
            />
          }
        />
        <Route
          path="signup"
          element={
            <ComingSoon
              emoji="📝"
              title="Sign up"
              text="The signup screen is coming in the next steps."
            />
          }
        />
        <Route
          path="*"
          element={
            <ComingSoon
              emoji="🥅"
              title="Page not found"
              text="That page does not exist. Let's get you back on the pitch."
            />
          }
        />
      </Route>
    </Routes>
  );
}

export default App;