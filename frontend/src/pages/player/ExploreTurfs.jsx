import Topbar from "../../components/Topbar";
import VenueExplorer from "../../components/VenueExplorer";

export default function ExploreTurfs() {
  return (
    <>
      <Topbar greeting="Explore Turfs" subtitle="Search turfs, or find the ones near you." />
      <VenueExplorer basePath="/player/turfs" />
    </>
  );
}