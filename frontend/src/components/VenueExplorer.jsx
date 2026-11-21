import { useEffect, useMemo, useState } from "react";
import { Search, LocateFixed, X } from "lucide-react";
import VenueCard from "./VenueCard";
import useDebounced from "../lib/useDebounced";
import useGeolocation from "../lib/useGeolocation";
import { fetchVenues } from "../lib/venueApi";

const PAGE_SIZE = 9;

export default function VenueExplorer({ basePath }) {
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [radiusKm, setRadiusKm] = useState("10");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const geo = useGeolocation();
  const debouncedSearch = useDebounced(search.trim());

  const near = geo.status === "ready" ? geo.coords : null;
  const effectiveSort = near ? (sort === "newest" ? "nearest" : sort) : sort === "nearest" ? "newest" : sort;

  const params = useMemo(
    () => ({
      search: debouncedSearch,
      maxPrice,
      sort: effectiveSort,
      page,
      limit: PAGE_SIZE,
      ...(near ? { lat: near.lat, lng: near.lng, radiusKm } : {}),
    }),
    [debouncedSearch, maxPrice, effectiveSort, page, near, radiusKm]
  );
  const key = JSON.stringify(params);

  const [result, setResult] = useState({ key: "", data: null, error: "" });

  useEffect(() => {
    const ctrl = new AbortController();
    fetchVenues(params, ctrl.signal)
      .then((data) => setResult({ key, data, error: "" }))
      .catch((err) => {
        if (err.name !== "AbortError") setResult({ key, data: null, error: err.message });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = result.key !== key;
  const venues = result.data?.venues ?? [];
  const totalPages = result.data?.totalPages ?? 1;

  // any filter change goes back to page 1
  const change = (setter) => (e) => { setter(e.target.value); setPage(1); };

  return (
    <div className="space-y-5 pb-10">
      <div className="card grid gap-3 p-4 md:grid-cols-[1fr_auto_auto_auto]">
        <label className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-(--ink-soft)" />
          <input
            className="field pl-9"
            placeholder="Search turfs by name or area"
            value={search}
            onChange={change(setSearch)}
          />
        </label>
        <select className="field" value={maxPrice} onChange={change(setMaxPrice)}>
          <option value="">Any price</option>
          <option value="1000">Up to Rs 1,000/hr</option>
          <option value="1500">Up to Rs 1,500/hr</option>
          <option value="2000">Up to Rs 2,000/hr</option>
          <option value="3000">Up to Rs 3,000/hr</option>
        </select>
        <select className="field" value={effectiveSort} onChange={change(setSort)}>
          {near && <option value="nearest">Nearest first</option>}
          <option value="newest">Newest</option>
          <option value="price_low">Price: low to high</option>
          <option value="price_high">Price: high to low</option>
        </select>
        {near ? (
          <button className="btn btn-outline" onClick={() => { geo.clear(); setPage(1); }}>
            <X size={16} /> Clear location
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => { geo.request(); setPage(1); }} disabled={geo.status === "asking"}>
            <LocateFixed size={16} /> {geo.status === "asking" ? "Locating…" : "Near me"}
          </button>
        )}
      </div>

      {near && (
        <div className="flex items-center gap-3 text-sm text-(--ink-soft)">
          Showing turfs within
          <select className="field !w-auto !py-1" value={radiusKm} onChange={change(setRadiusKm)}>
            {[2, 5, 10, 25, 50].map((r) => <option key={r} value={r}>{r} km</option>)}
          </select>
          of your location
        </div>
      )}
      {geo.error && <p className="text-sm text-red-600">{geo.error}</p>}

      {result.error && !loading && (
        <div className="card p-6 text-sm text-red-600">{result.error}</div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card h-64 animate-pulse" />
          ))}
        </div>
      ) : !result.error && venues.length === 0 ? (
        <div className="card p-10 text-center text-(--ink-soft)">
          No turfs found. Try a wider radius or clear the filters.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {venues.map((v) => (
            <VenueCard key={v._id} venue={v} to={`${basePath}/${v._id}`} />
          ))}
        </div>
      )}

      {totalPages > 1 && !loading && (
        <div className="flex items-center justify-center gap-3">
          <button className="btn btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="text-sm text-(--ink-soft)">Page {page} of {totalPages}</span>
          <button className="btn btn-outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}