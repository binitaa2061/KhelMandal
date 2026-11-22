import { useEffect, useRef, useState } from "react";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

let scriptPromise;
// Loads Google's sign-in script once for the whole site.
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.defer = true;
      s.onload = resolve;
      s.onerror = () => { scriptPromise = undefined; reject(new Error("Google script failed to load")); };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

// Google's own "Continue with Google" button. onCredential gets the signed-in proof
// that Google gives us; the server checks it with Google before trusting it.
export default function GoogleButton({ onCredential, text = "continue_with" }) {
  const box = useRef(null);
  const latest = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => { latest.current = onCredential; });

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !box.current) return;
        const dark = document.documentElement.classList.contains("dark");
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => latest.current(response.credential),
        });
        window.google.accounts.id.renderButton(box.current, {
          theme: dark ? "filled_black" : "outline",
          size: "large",
          shape: "pill",
          text,
          width: Math.min(400, Math.max(200, Math.round(box.current.offsetWidth) || 320)),
        });
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [text]);

  if (!CLIENT_ID) {
    return (
      <p className="text-center text-xs text-(--ink-soft)">
        Google sign-in is not set up yet (VITE_GOOGLE_CLIENT_ID is missing).
      </p>
    );
  }
  if (failed) {
    return <p className="text-center text-xs text-red-600">Could not load Google sign-in. Check your internet connection.</p>;
  }
  return <div ref={box} className="flex min-h-11 w-full justify-center" />;
}