import "server-only";
import { friendlySearchErrors } from "./search-validation";
import type { TravelPackage, ValidationErrors } from "@/app/data/travelPackages";
import { ApiError, getPackage, searchStays } from "./api";
import { sortStayResults, staySearchQuery, type StayResult, type StaySearchParams } from "./stays";

export type StayHit = StayResult & { product: TravelPackage | null };
export type StaySearchOutcome =
  | { ok: true; data: StayHit[]; nights: number }
  | { ok: false; status: number; message: string; errors: ValidationErrors; retryAfter?: string };

async function run(params: StaySearchParams & { stars?: string; search?: string }, token?: string | null) {
  // Stelle minime e nome dell'hotel li filtra il backend (§9.5).
  const response = await searchStays(staySearchQuery(params), token);
  const filtered = response.data;
  // La ricerca non restituisce immagini: le prende dal dettaglio del pacchetto (§2.3). Un dettaglio mancante non blocca i risultati.
  const products: (TravelPackage | null)[] = [];
  for (let offset = 0; offset < filtered.length; offset += 6) {
    products.push(...await Promise.all(filtered.slice(offset, offset + 6).map((hit) => getPackage(hit.packageSlug, token).catch(() => null))));
  }
  const withProduct = filtered.map((hit, index) => ({ ...hit, product: products[index] }));
  const order = sortStayResults(withProduct);
  return { data: order as StayHit[], nights: response.meta.nights };
}

export async function searchStayHotels(params: StaySearchParams & { stars?: string; search?: string }, token?: string | null): Promise<StaySearchOutcome> {
  try {
    try { return { ok: true, ...await run(params, token) }; }
    catch (error) { if (token && error instanceof ApiError && error.status === 401) return { ok: true, ...await run(params) }; throw error; }
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 429) return { ok: false, status: 429, message: "Hai effettuato molte ricerche ravvicinate. Attendi qualche istante e riprova.", errors: {}, retryAfter: error.retryAfter };
      if (error.status === 422) { const [first, ...rest] = friendlySearchErrors(error.payload.errors); return { ok: false, status: 422, message: first ?? "Controlla i dati della ricerca e riprova.", errors: rest.length ? { search: rest } : {} }; }
      return { ok: false, status: error.status, message: error.status >= 500 ? "La ricerca degli hotel non è momentaneamente disponibile. Riprova tra poco." : error.payload.message || "Ricerca non riuscita.", errors: {} };
    }
    console.error(error);
    return { ok: false, status: 503, message: "La ricerca degli hotel non è momentaneamente raggiungibile. Riprova tra poco.", errors: {} };
  }
}
