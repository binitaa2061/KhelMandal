// Collects every image in src/assets/photos. A missing file simply returns null.
const files = import.meta.glob("../assets/photos/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
});

// photo("hero") finds hero.jpg, hero.png, hero.webp...
export function photo(name) {
  const path = Object.keys(files).find(
    (file) => file.split("/").pop().replace(/\.[^.]+$/, "") === name
  );
  return path ? files[path] : null;
}