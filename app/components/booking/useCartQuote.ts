"use client";
import { useEffect, useState } from "react";
import type { CartQuote, CartRequest } from "@/lib/booking-types";
import { RequestError, travelRequest } from "@/lib/client-api";
import { useCart } from "./CartProvider";
import { retryAfterSeconds } from "@/lib/stays";

export function useCartQuote(payload: CartRequest | null) {
  const { agency, sessionVersion } = useCart();
  const serialized = payload ? JSON.stringify(payload) : "";
  const key = `${agency}:${sessionVersion}:${serialized}`;
  const displayKey = payload ? `${agency}:${sessionVersion}:${JSON.stringify({ passengers: payload.passengers, items: payload.items })}` : "";
  const [state, setState] = useState<{ key: string; displayKey?: string; quote?: CartQuote; error?: RequestError }>({ key: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!serialized) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      travelRequest<{ data: CartQuote }>("cart/quote", { method: "POST", body: serialized, signal: controller.signal }).then((result) => { if (!controller.signal.aborted) setState({ key, displayKey, quote: result.data }); }).catch((error) => {
        if (!controller.signal.aborted) setState((previous) => ({ ...previous, key, error: error instanceof RequestError ? error : new RequestError(503, "Il preventivo non è raggiungibile. Riprova.") }));
      });
    }, 350);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [key, serialized, displayKey, attempt]);
  // 429: rispetta Retry-After e ricalcola da solo (§8.1).
  const throttled = state.key === key && state.error?.status === 429 ? retryAfterSeconds(state.error.retryAfter) : null;
  useEffect(() => {
    if (throttled == null) return;
    const timer = window.setTimeout(() => { setState((previous) => ({ ...previous, key: "", error: undefined })); setAttempt((value) => value + 1); }, throttled * 1000);
    return () => window.clearTimeout(timer);
  }, [throttled, key]);
  return { quote: state.key === key && !state.error ? state.quote : undefined, previousQuote: state.displayKey === displayKey ? state.quote : undefined, error: state.key === key ? state.error : undefined, loading: !!serialized && state.key !== key, retry: () => { setState((previous) => ({ ...previous, key: "", error: undefined })); setAttempt((value) => value + 1); } };
}
