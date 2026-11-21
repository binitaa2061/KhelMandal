import { useCallback, useState } from "react";

export default function useGeolocation() {
  const [status, setStatus] = useState("idle"); // idle | asking | ready | error
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState("");

  const request = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("error");
      setError("Your browser does not support location.");
      return;
    }
    setStatus("asking");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus("ready");
        setError("");
      },
      (err) => {
        setStatus("error");
        setError(
          err.code === 1
            ? "Location permission was blocked. Allow it in the browser address bar and try again."
            : "Could not get your location. Please try again."
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, []);

  const clear = useCallback(() => {
    setCoords(null);
    setStatus("idle");
    setError("");
  }, []);

  return { status, coords, error, request, clear };
}