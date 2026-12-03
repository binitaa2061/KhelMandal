import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, MapPin, Clock, Banknote, ExternalLink } from "lucide-react";
import AvailabilityPicker from "../components/AvailabilityPicker";
import FavouriteButton from "../components/FavouriteButton";
import BookingPanel from "../components/BookingPanel";
import { photo } from "../lib/photos";
import { formatRs } from "../lib/format";
import { fetchVenue } from "../lib/venueApi";
import {
  venuePrice, venueOpen, venueClose, venueAddress, to12h, mapsLink, samplePhotoName,
} from "../lib/venueFields";
import { useReturnFromPayment } from "../lib/pendingPayment";

export default function VenueDetail({ backTo, backLabel = "Back to turfs" }) {
  const { id } = useParams();
  useReturnFromPayment();
  const [state, setState] = useState({ id: "", venue: null, error: "" });
  const [slot, setSlot] = useState({ date: "", freeRanges: [], bookedRanges: [], loading: true });
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchVenue(id, ctrl.signal)
      .then((data) => setState({ id, venue: data.venue ?? data, error: "" }))
      .catch((e) => e.name !== "AbortError" && setState({ id, venue: null, error: e.message }));
    return () => ctrl.abort();
  }, [id]);

  const loading = state.id !== id;
  const v = state.venue;

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-6 pb-12">
      <Link to={backTo} className="inline-flex items-center gap-2 text-sm text-(--ink-soft) hover:text-(--ink)">
        <ArrowLeft size={16} /> {backLabel}
      </Link>

      {loading ? (
        <div className="card h-96 animate-pulse" />
      ) : state.error ? (
        <div className="card p-8 text-sm text-red-600">{state.error}</div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <img src={photo(samplePhotoName(v._id))} alt={v.name} className="h-56 w-full object-cover sm:h-72" />
            <div className="space-y-3 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <h1 className="text-2xl font-semibold text-(--ink)">{v.name}</h1>
                <FavouriteButton venueId={v._id} venueName={v.name} variant="plain" />
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-(--ink-soft)">
                <span className="flex items-center gap-1.5"><MapPin size={15} /> {venueAddress(v) || "Address not added"}</span>
                <span className="flex items-center gap-1.5"><Clock size={15} /> {venueOpen(v) ? `${to12h(venueOpen(v))} – ${to12h(venueClose(v))}` : "Hours not set"}</span>
                {venuePrice(v) !== null && (
                  <span className="flex items-center gap-1.5"><Banknote size={15} /> {formatRs(venuePrice(v))} per hour</span>
                )}
              </div>
            </div>
          </div>

          <section className="card space-y-3 p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-(--ink)">About this turf</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-(--ink-soft)">
              {v.description?.trim() || "The owner has not added a description yet."}
            </p>
            <a href={mapsLink(v)} target="_blank" rel="noreferrer" className="btn btn-outline inline-flex">
              <ExternalLink size={16} /> Open in Google Maps
            </a>
          </section>

          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-(--ink)">Availability</h2>
            <p className="text-sm text-(--ink-soft)">You can book up to 14 days ahead, for 1 hour or more.</p>
            <AvailabilityPicker venueId={v._id} refreshKey={refreshKey} onData={setSlot} />
            <BookingPanel
              venue={v}
              date={slot.date}
              freeRanges={slot.freeRanges}
              bookedRanges={slot.bookedRanges}
              loading={slot.loading}
              onSlotTaken={() => setRefreshKey((k) => k + 1)}
            />
          </section>
        </>
      )}
    </div>
  );
}