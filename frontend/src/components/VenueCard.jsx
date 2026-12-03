import { Link } from "react-router";
import { MapPin, Clock, Navigation } from "lucide-react";
import FavouriteButton from "./FavouriteButton";
import { photo } from "../lib/photos";
import { formatRs } from "../lib/format";
import {
  venuePrice, venueOpen, venueClose, venueAddress, to12h, samplePhotoName,
} from "../lib/venueFields";

export default function VenueCard({ venue, to, onUnfavourite }) {
  const price = venuePrice(venue);
  const open = venueOpen(venue);
  const close = venueClose(venue);
  return (
    <Link
      to={to}
      className="card group block overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative h-40 overflow-hidden">
        <img
          src={photo(samplePhotoName(venue._id))}
          alt={venue.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {typeof venue.distanceKm === "number" && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
            <Navigation size={12} /> {venue.distanceKm} km away
          </span>
        )}
        <FavouriteButton venueId={venue._id} venueName={venue.name} onRemoved={onUnfavourite} />
      </div>
      <div className="space-y-2 p-4">
        <h3 className="truncate text-base font-semibold text-(--ink)">{venue.name}</h3>
        <p className="flex items-center gap-1.5 text-sm text-(--ink-soft)">
          <MapPin size={14} className="shrink-0" />
          <span className="truncate">{venueAddress(venue) || "Address not added"}</span>
        </p>
        <div className="flex items-center justify-between pt-1 text-sm">
          <span className="flex items-center gap-1.5 text-(--ink-soft)">
            <Clock size={14} />
            {open && close ? `${to12h(open)} – ${to12h(close)}` : "Hours not set"}
          </span>
          {price !== null && (
            <span className="font-semibold text-(--ink)">
              {formatRs(price)}
              <span className="font-normal text-(--ink-soft)"> /hr</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}