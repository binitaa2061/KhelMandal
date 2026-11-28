import { useEffect } from "react";
import { useNavigate } from "react-router";

// Remembers (in this browser tab only) that the player left for a payment page,
// so that pressing the browser's Back button can lead to a clear status page.
const KEY = "km_pending_payment";
const MAX_AGE_MS = 15 * 60 * 1000; // a bit longer than the 10-minute slot hold

export function rememberPendingPayment(paymentId) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ id: paymentId, at: Date.now() })); } catch { /* ignore */ }
}
export function clearPendingPayment() {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}
// Returns the payment id once (and forgets it), or null
export function takePendingPayment() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    sessionStorage.removeItem(KEY);
    return saved && Date.now() - saved.at < MAX_AGE_MS ? saved.id : null;
  } catch { return null; }
}

// Use on the page the player leaves from. If they come back with the Back button,
// they are taken to the payment status page.
export function useReturnFromPayment() {
  const navigate = useNavigate();
  useEffect(() => {
    const goBackToStatus = () => {
      const id = takePendingPayment();
      if (id) navigate(`/player/payment/result?payment=${id}&from=back`, { replace: true });
    };
    // The page was loaded again by the Back button
    const nav = performance.getEntriesByType?.("navigation")?.[0];
    if (nav?.type === "back_forward") goBackToStatus();
    // The page was restored from the browser's memory by the Back button
    const onShow = (e) => { if (e.persisted) goBackToStatus(); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [navigate]);
}