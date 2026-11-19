import { photo } from "../lib/photos";
import PitchLines from "./PitchLines";

// Shows src/assets/photos/<name>.* or, if it does not exist yet, a green placeholder.
// className sets the size and shape (e.g. "h-24 w-32 rounded-xl").
function Photo({ name, alt = "", className = "" }) {
  const src = photo(name);

  return (
    <div className={`overflow-hidden bg-brand-700 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="relative h-full w-full" aria-hidden="true">
          <PitchLines className="text-white/25" />
        </div>
      )}
    </div>
  );
}

export default Photo;