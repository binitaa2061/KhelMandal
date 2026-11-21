import VenueExplorer from "../components/VenueExplorer";

export default function VenuesPublic() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-semibold text-(--ink)">Find a turf</h1>
      <p className="mb-6 text-sm text-(--ink-soft)">Search by name or area, or use Near me.</p>
      <VenueExplorer basePath="/venues" />
    </div>
  );
}