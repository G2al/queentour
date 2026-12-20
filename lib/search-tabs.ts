import type { BookingMode } from "@/app/data/travelPackages";

/**
 * Schede della ricerca (home e /pacchetti).
 *
 * Ogni scheda ha un componente di form (app/components/search/forms.tsx, mappa `SEARCH_FORMS`) e questa configurazione.
 * Per attivare una scheda quando il backend pubblicherà il suo endpoint di ricerca:
 *   1. metti `endpoint` (percorso /api/v1/...) e `active: true`;
 *   2. nel suo form collega l'invio ai risultati (`resultsPath`), come fanno Hotel e Pacchetti.
 * La grafica (schede, card, campi) resta la stessa. I prodotti trovati vanno nello stesso carrello con il loro `mode`.
 */
export type SearchTabId = "hotel" | "pacchetti" | "volo" | "transfer" | "escursioni";
export type SearchIcon = "bed" | "plane-bed" | "plane" | "car" | "compass";
export type SearchField = "destination" | "dates" | "flexible" | "rooms" | "stars" | "offerType" | "hotelName" | "airport" | "departureMonth" | "passengers" | "from" | "to" | "datetime" | "luggage" | "date" | "category";

export type SearchTab = {
  id: SearchTabId;
  label: string;
  icon: SearchIcon;
  /** Modalità del prodotto nel carrello (`items[].mode`). Il volo singolo non ha ancora una modalità nel backend. */
  mode: BookingMode | null;
  /** Endpoint di ricerca del backend (senza host); null finché non esiste. */
  endpoint: string | null;
  /** Pagina dei risultati del frontend. */
  resultsPath: string;
  fields: SearchField[];
  active: boolean;
};

export const SEARCH_TABS: SearchTab[] = [
  // Listini hotel importati dal pannello (Solo Land): ricerca prezzi per date e ospiti.
  { id: "hotel", label: "Hotel", icon: "bed", mode: "hotel_only", endpoint: "/stays/search", resultsPath: "/pacchetti", fields: ["destination", "flexible", "dates", "rooms", "stars", "offerType", "hotelName"], active: true },
  // Pacchetti con volo: catalogo /packages, solo le proposte prenotabili come volo + hotel.
  { id: "pacchetti", label: "Pacchetti volo + hotel", icon: "plane-bed", mode: "flight_hotel", endpoint: "/packages", resultsPath: "/pacchetti", fields: ["destination", "airport", "departureMonth", "rooms"], active: true },
  { id: "volo", label: "Volo", icon: "plane", mode: null, endpoint: null, resultsPath: "/pacchetti", fields: ["airport", "destination", "dates", "passengers"], active: false },
  { id: "transfer", label: "Transfer", icon: "car", mode: "transfer", endpoint: null, resultsPath: "/pacchetti", fields: ["from", "to", "datetime", "passengers", "luggage"], active: false },
  { id: "escursioni", label: "Escursioni", icon: "compass", mode: "excursion", endpoint: null, resultsPath: "/pacchetti", fields: ["destination", "date", "passengers", "category"], active: false },
];

export const DEFAULT_SEARCH_TAB: SearchTabId = "hotel";

export function searchTab(value: string | null | undefined): SearchTab {
  return SEARCH_TABS.find((tab) => tab.id === value) ?? SEARCH_TABS.find((tab) => tab.id === DEFAULT_SEARCH_TAB)!;
}

/** Categorie delle escursioni: quando il backend pubblicherà l'endpoint arriveranno da lì. */
export const EXCURSION_CATEGORIES = ["Cairo", "Luxor"];
