import Topbar from "../../components/Topbar";
import BookingsView from "../../components/BookingsView";

const TABS = [
  { id: "all", view: "history", label: "All", empty: "No booking history yet." },
  { id: "completed", view: "completed", label: "Completed", empty: "No completed games yet." },
  { id: "cancelled", view: "cancelled", label: "Cancelled", empty: "No cancelled bookings." },
  { id: "refunded", view: "refunded", label: "Refunded", empty: "No refunds yet." },
];

export default function BookingHistory() {
  return (
    <>
      <Topbar title="Booking History" />
      <BookingsView tabs={TABS} />
    </>
  );
}