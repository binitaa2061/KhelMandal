import { CalendarDays } from "lucide-react";
import Photo from "../../components/Photo";
import StatusPill from "../../components/StatusPill";
import Topbar from "../../components/Topbar";
import { formatRs } from "../../lib/format";

const history = [
  { photo: "turf-1", name: "Futsal Arena", when: "Sun, 09 Nov • 6:00 PM – 7:00 PM", status: "completed", price: 1500 },
  { photo: "turf-2", name: "PlayZone Futsal", when: "Sat, 01 Nov • 5:00 PM – 6:00 PM", status: "completed", price: 1200 },
  { photo: "turf-3", name: "Sportify Arena", when: "Sun, 26 Oct • 7:00 PM – 8:00 PM", status: "cancelled", price: 1400 },
  { photo: "turf-4", name: "Futsal Arena", when: "Sat, 18 Oct • 6:00 PM – 7:00 PM", status: "completed", price: 1500 },
];

function BookingHistory() {
  return (
    <>
      <Topbar title="Booking History" />

      <div className="card divide-y divide-line pb-0">
        {history.map((item) => (
          <article
            key={item.when}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5"
          >
            <Photo name={item.photo} className="h-16 w-24 shrink-0 rounded-lg" />

            <div className="flex-1">
              <h3 className="text-base">{item.name}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
                <CalendarDays size={15} aria-hidden="true" /> {item.when}
              </p>
            </div>

            <div className="sm:w-32">
              <StatusPill status={item.status} />
            </div>
            <p className="font-semibold sm:w-24 sm:text-right">
              {formatRs(item.price)}
            </p>
            {/* Placeholder: invoices are not built yet */}
            <button type="button" className="btn btn-outline btn-square">
              View Invoice
            </button>
          </article>
        ))}
      </div>

      <p className="mt-6 pb-10 text-center text-xs text-ink-soft">
        Sample data for the design preview.
      </p>
    </>
  );
}

export default BookingHistory;