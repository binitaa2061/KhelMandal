import Topbar from "../../components/Topbar";
import BookingsView from "../../components/BookingsView";

const TABS = [
  { id: "all", view: "active", label: "All", empty: "You have no upcoming bookings." },
  { id: "upcoming", view: "upcoming", label: "Upcoming games", empty: "No upcoming games." },
  { id: "awaiting", view: "awaiting", label: "Awaiting payment", empty: "Nothing is waiting for payment." },
];

export default function MyBookings() {
  return (
    <>
      <Topbar title="My Bookings" />
      <BookingsView tabs={TABS} actions emptyLink={{ to: "/player/turfs", label: "Explore turfs" }} />
    </>
  );
}