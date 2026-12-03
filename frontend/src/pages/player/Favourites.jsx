import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Heart } from "lucide-react";
import Topbar from "../../components/Topbar";
import VenueCard from "../../components/VenueCard";
import { fetchFavouriteVenues } from "../../lib/favouriteApi";

export default function Favourites() {
  const [state, setState] = useState({ loading: true, venues: [], error: "" });
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let live = true;
    setState({ loading: true, venues: [], error: "" });
    fetchFavouriteVenues()
      .then(({ data }) => live && setState({ loading: false, venues: data.venues || [], error: "" }))
      .catch((e) => live && setState({ loading: false, venues: [], error: e.message }));
    return () => { live = false; };
  }, [tries]);

  // After the heart is un-filled the card leaves the list straight away.
  const drop = (id) => setState((s) => ({ ...s, venues: s.venues.filter((v) => v._id !== id) }));

  return (
    <>
      <Topbar title="Favourite Turfs" />
      <div className="mx-auto max-w-5xl space-y-5 pb-12">
        {state.loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="card h-64 animate-pulse" />)}
          </div>
        ) : state.error ? (
          <div className="card space-y-3 p-8 text-center">
            <p className="text-sm text-red-600">{state.error}</p>
            <button type="button" className="btn btn-outline" onClick={() => setTries((t) => t + 1)}>Try again</button>
          </div>
        ) : state.venues.length === 0 ? (
          <div className="card space-y-3 p-10 text-center">
            <Heart size={28} className="mx-auto text-(--ink-soft)" />
            <h2 className="text-lg font-semibold text-(--ink)">No favourite turfs yet</h2>
            <p className="text-sm text-(--ink-soft)">Tap the heart on any turf to keep it here.</p>
            <Link to="/player/turfs" className="btn btn-primary inline-flex">Explore turfs</Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {state.venues.map((v) => (
              <VenueCard key={v._id} venue={v} to={`/player/turfs/${v._id}`} onUnfavourite={drop} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}