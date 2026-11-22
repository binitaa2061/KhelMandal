import { useEffect, useState } from "react";
import useDebounced from "./useDebounced";
import { usernameProblem } from "./usernameRules";
import { authRequest } from "./authApi";

// Asks the server (after a short pause in typing) whether a username is free.
// Returns { checking, available } where available is true / false / null (unknown yet).
export default function useUsernameCheck(username) {
  const wanted = username.trim().toLowerCase();
  const settled = useDebounced(wanted, 400);
  const [result, setResult] = useState({ name: "", available: null });

  useEffect(() => {
    if (!settled || usernameProblem(settled)) return;
    let cancelled = false;
    authRequest(`/auth/username-available?username=${encodeURIComponent(settled)}`, { method: "GET" })
      .then(({ data }) => !cancelled && setResult({ name: settled, available: data.available }))
      .catch(() => {}); // if the check fails, the server still checks again when signing up
    return () => { cancelled = true; };
  }, [settled]);

  const valid = wanted && !usernameProblem(wanted);
  const known = result.name === wanted;
  return { checking: Boolean(valid) && !known, available: valid && known ? result.available : null };
}