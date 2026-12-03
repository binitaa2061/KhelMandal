import { Heart } from "lucide-react";
import { useFavourites } from "../lib/favouritesStore";
import { useNotify } from "../context/NotificationContext";

// Heart for players only. `variant="overlay"` sits on a photo, "plain" sits on the page.
export default function FavouriteButton({ venueId, venueName = "this turf", variant = "overlay", onRemoved }) {
  const { isPlayer } = useFavourites();
  if (!isPlayer) return null;
  return <Heart_ venueId={venueId} venueName={venueName} variant={variant} onRemoved={onRemoved} />;
}

function Heart_({ venueId, venueName, variant, onRemoved }) {
  const { ready, has, toggle } = useFavourites();
  const notify = useNotify();
  const saved = has(venueId);

  const press = async (e) => {
    e.preventDefault();   // the card around it is a link: don't open the turf
    e.stopPropagation();
    if (!ready) return;
    const r = await toggle(venueId);
    if (!r.ok) {
      if (r.message) notify({ type: "error", title: "Couldn't update favourites", message: r.message });
      return;
    }
    if (!r.saved) onRemoved?.(venueId);
  };

  const look =
    variant === "overlay"
      ? "absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/70"
      : "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-(--line) text-(--ink) hover:bg-(--line)/40";

  return (
    <button
      type="button"
      onClick={press}
      disabled={!ready}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${venueName} from favourites` : `Add ${venueName} to favourites`}
      className={`${look} transition disabled:opacity-60`}
    >
      <Heart size={18} className={saved ? "fill-red-500 text-red-500" : ""} />
    </button>
  );
}