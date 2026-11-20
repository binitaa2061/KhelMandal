import { useEffect, useState } from "react";

// Removes a grey or white background (like a checkerboard saved inside a screenshot)
// from a picture of a green figure. Neutral pixels become transparent, green ones stay.
// If edges look rough or parts of the figure vanish, adjust these two numbers.
const LOW = 6; // greenness below this: fully transparent
const HIGH = 28; // greenness above this: fully visible

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function removeNeutralBackground(src) {
  const img = await loadImage(src);
  const scale = Math.min(1, 500 / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, width, height);

  const frame = ctx.getImageData(0, 0, width, height);
  const px = frame.data;

  for (let i = 0; i < px.length; i += 4) {
    // How much greener than the other colours this pixel is (0 for grey and white)
    const greenness = px[i + 1] - Math.max(px[i], px[i + 2]);
    const keep = Math.min(1, Math.max(0, (greenness - LOW) / (HIGH - LOW)));
    px[i + 3] = Math.round(px[i + 3] * keep);
  }

  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL("image/png");
}

const finished = new Map();
const running = new Map();

// Returns the picture without its background, or null while it is being prepared
export function useKeyedArt(src) {
  const [result, setResult] = useState(() => (src && finished.get(src)) || null);

  useEffect(() => {
    if (!src) return;
    let cancelled = false;

    if (!running.has(src)) {
      running.set(
        src,
        removeNeutralBackground(src).then((url) => {
          finished.set(src, url);
          return url;
        })
      );
    }

    running
      .get(src)
      .then((url) => {
        if (!cancelled) setResult(url);
      })
      .catch(() => {
        // the picture could not be read: show nothing instead of a block
      });

    return () => {
      cancelled = true;
    };
  }, [src]);

  return src ? result : null;
}