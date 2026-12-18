"use client";
import { useEffect, useState } from "react";
import { RequestError, travelRequest } from "@/lib/client-api";
import { retryAfterSeconds, staySearchQuery, type StaySearchParams, type StaySearchResponse } from "@/lib/stays";

const DEBOUNCE_MS = 500;

/** GET /stays/search con debounce; su 429 attende Retry-After e riprova da solo (§8.1). */
export function useStaySearch(params: StaySearchParams | null) {
  const query = params ? staySearchQuery(params) : "";
  const [state, setState] = useState<{ query: string; response?: StaySearchResponse; error?: RequestError }>({ query: "" });
  const [attempt, setAttempt] = useState(0);
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      travelRequest<StaySearchResponse>(`stays/search?${query}`, { signal: controller.signal })
        .then((response) => { if (!controller.signal.aborted) { setRetryAt(null); setState({ query, response }); } })
        .catch((error) => {
          if (controller.signal.aborted) return;
          const failure = error instanceof RequestError ? error : new RequestError(503, "La ricerca non è raggiungibile. Riprova.");
          if (failure.status === 429) setRetryAt(Date.now() + retryAfterSeconds(failure.retryAfter) * 1000);
          setState((previous) => ({ ...previous, query, error: failure }));
        });
    }, DEBOUNCE_MS);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [query, attempt]);

  // Dopo un 429 conta i secondi e ripete la stessa ricerca allo scadere di Retry-After.
  useEffect(() => {
    if (retryAt == null) return;
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    const retry = window.setTimeout(() => { setRetryAt(null); setState({ query: "" }); setAttempt((value) => value + 1); }, Math.max(0, retryAt - Date.now()));
    return () => { window.clearInterval(tick); window.clearTimeout(retry); };
  }, [retryAt]);

  const current = state.query === query;
  return {
    response: current && !state.error ? state.response : undefined,
    error: current ? state.error : undefined,
    loading: !!query && !current,
    retryIn: retryAt != null ? Math.max(0, Math.ceil((retryAt - now) / 1000)) : null,
    retry: () => { setRetryAt(null); setState({ query: "" }); setAttempt((value) => value + 1); },
  };
}
