// Solo Land (hotel da listino): tipi e funzioni pure per GET /stays/search, senza dipendenze da React o dal server.
import type { SearchRoom } from "./search-guests.ts";

export type StayStatus = "available" | "on_request" | "unavailable";
export type CancellationBand = { from: string | null; to: string | null; label: string; penalty: number | null; manualReview: boolean };
export type StaySupplement = { date: string; label: string; labelEn?: string | null; originalLabel?: string; perPerson: Record<string, number> | number[]; total: number; selected?: boolean };
export type StayNight = { date: string; bandId: number; season: string | null; amounts: Record<string, number> | number[]; total: number };
export type StayOption = {
  rateSheetId: number; rateSheetRoomId: number; roomTypeId: number; roomType: string; name: string;
  board: string; currency: string; adults: number; childrenAges: number[];
  status: StayStatus; reasons: string[]; availableRooms: number; nights: StayNight[];
  adultsTotal: number; childrenTotal: number; supplementsTotal: number;
  mandatorySupplements: StaySupplement[]; optionalSupplements: StaySupplement[];
  total: number | null; releaseDate: string | null; cancellation: CancellationBand[];
  /** §9.3-9.4: combinazioni ammesse ("2A+1C") e motivo dell'esclusione ("occupancy"). */
  occupancies?: string[]; reasonCode?: string | null;
};
export type StaySearchRoom = { index: number; adults: number; childrenAges: number[]; options: StayOption[] };
export type StayResult = {
  hotel: { id: number; name: string; slug: string; stars: number | null };
  destination: { name: string; slug: string };
  packageId: number; packageSlug: string; rateSheetId: number; board: string; currency: string;
  rooms: StaySearchRoom[]; status: StayStatus; reasons: string[]; total: number | null;
};
export type StaySearchResponse = { data: StayResult[]; meta: { checkIn: string; checkOut: string; nights: number } };
export type StaySearchParams = { destination?: string; check_in: string; check_out: string; rooms: SearchRoom[]; stars?: string; search?: string };

/** Regole d'età di un listino (§9.2): servono solo a spiegare il prezzo, il calcolo resta del backend. */
export type HotelAgeRules = { adultFromAge: number; childMaxAge: number; children?: { position: number; ageBands: { minAge: number; maxAge: number }[] }[]; provisional?: boolean };
export type StayRules = {
  limits: { maxRooms: number; maxAdultsPerRoom: number; maxChildrenPerRoom: number; minNights: number; maxNights: number };
  guestAges: { adultFromAge: number; childMaxAge: number };
  destinations: { slug: string; name: string; checkInFrom: string; checkOutTo: string }[];
  hotels: { destination: { slug: string; name: string }; hotel: { id: number; name: string; slug: string; stars: number | null }; packageSlug: string; checkInFrom: string; checkOutTo: string; rules: HotelAgeRules }[];
};
/** Blocco `rateSheet` del dettaglio (§9.3), null per i pacchetti manuali. */
export type RateSheetInfo = { rules: HotelAgeRules; roomTypes: { roomTypeId: number; occupancies: string[]; occupancyText: string }[] };

export const MAX_STAY_NIGHTS = 30;
/** Età con cui si chiedono gli ospiti nel modulo (§1.2, §9.2): adulti 18+, minori 0-17 con l'età reale. */
export const GUEST_ADULT_FROM_AGE = 18;

/** Query string in formato Laravel: rooms[0][adults]=2&rooms[0][children][]=10 (§1.3). */
export function staySearchQuery(params: StaySearchParams) {
  const { destination, check_in, check_out, rooms } = params;
  const query = new URLSearchParams();
  if (destination) query.append("destination", destination);
  query.append("check_in", check_in);
  query.append("check_out", check_out);
  if (params.stars) query.append("stars", params.stars);
  if (params.search?.trim()) query.append("search", params.search.trim().slice(0, 100));
  rooms.forEach((room, index) => {
    query.append(`rooms[${index}][adults]`, String(room.adults));
    room.children.forEach((age) => { if (age != null) query.append(`rooms[${index}][children][]`, String(age)); });
  });
  return query.toString();
}

/** Ricerca completa: date presenti e coerenti, da 1 a 4 camere, età di ogni bambino indicata. */
export function canSearchStays(params: Partial<StaySearchParams>): params is StaySearchParams {
  const { check_in, check_out, rooms } = params;
  if (!check_in || !check_out || check_out <= check_in || !rooms?.length || rooms.length > 4) return false;
  return rooms.every((room) => room.adults >= 1 && !room.children.includes(null));
}

const STATUS_ORDER: Record<StayStatus, number> = { available: 0, on_request: 1, unavailable: 2 };
/** Mantiene l'ordine del backend (sort_order) e sposta in fondo gli hotel su richiesta e non disponibili. */
export function sortStayResults(results: StayResult[]) {
  return results.map((result, index) => ({ result, index })).sort((a, b) => STATUS_ORDER[a.result.status] - STATUS_ORDER[b.result.status] || a.index - b.index).map(({ result }) => result);
}

/** Opzione proposta di default: la disponibile più economica, altrimenti la prima su richiesta. Le opzioni arrivano già ordinate per prezzo. */
export function defaultStayOption(options: StayOption[]) {
  return options.find((option) => option.status === "available") ?? options.find((option) => option.status === "on_request") ?? null;
}

/** Prezzo "da" della singola camera richiesta: la disponibile più economica, altrimenti la più economica su richiesta. */
export function cheapestOption(room: StaySearchRoom) {
  return defaultStayOption(room.options);
}

/** Fasce di penale da mostrare: la fascia gratuita con `to` già passato non va mostrata (§2.5). */
export function visibleCancellation(bands: CancellationBand[] | undefined, today: string) {
  return (bands ?? []).filter((band) => !(band.from == null && band.to != null && band.to < today));
}

/** true quando l'importo della penale non è determinabile in automatico (§2.5). */
export function penaltyNeedsReview(band: CancellationBand) {
  return band.penalty == null || band.manualReview;
}

/** `availabilityProblems` può essere un oggetto o un array vuoto (serializzazione PHP). */
export function problemsOf(value: Record<string, string> | unknown[] | null | undefined): Record<string, string> {
  return value && !Array.isArray(value) ? value : {};
}

/** Secondi di attesa da un header Retry-After (secondi o data HTTP); 60 se assente o non valido, al massimo 120. */
export function retryAfterSeconds(value: string | null | undefined, now = Date.now()) {
  if (!value) return 60;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.min(120, Math.max(1, Math.ceil(seconds)));
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.min(120, Math.max(1, Math.ceil((date - now) / 1000))) : 60;
}

export const stayStatusLabel: Record<StayStatus, string> = { available: "Disponibile", on_request: "Su richiesta", unavailable: "Non disponibile" };


/** Nome del supplemento nella lingua del sito (§9.6): l'inglese ricade sull'italiano. */
export function supplementLabel(item: Pick<StaySupplement, "label" | "labelEn">, locale: string) {
  return locale === "en" && item.labelEn ? item.labelEn : item.label;
}

/**
 * Data di nascita da giorno e mese, sapendo l'età al check-in.
 * L'anno è l'unico che dà quell'età: chi compie gli anni dopo il check-in è nato un anno prima.
 * null se la data non esiste (es. 29 febbraio in un anno non bisestile).
 */
export function birthDateFromAge(day: number, month: number, age: number, checkIn: string) {
  const [year, inMonth, inDay] = checkIn.split("-").map(Number);
  if (!year || !Number.isInteger(day) || !Number.isInteger(month) || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const birthYear = year - age - (month > inMonth || (month === inMonth && day > inDay) ? 1 : 0);
  const value = new Date(Date.UTC(birthYear, month - 1, day));
  if (value.getUTCMonth() !== month - 1) return null;
  return value.toISOString().slice(0, 10);
}

/** Quanti ospiti dichiarati minorenni il listino conta come adulti (età da `adultFromAge`). */
export function teensAsAdults(children: (number | null)[], rules?: Pick<HotelAgeRules, "adultFromAge"> | null) {
  return rules ? children.filter((age) => age != null && age >= rules.adultFromAge && age < GUEST_ADULT_FROM_AGE).length : 0;
}

/** Fasce d'età dei bambini in parole: "1° bambino 0-12 anni; 2° bambino 0-6 o 7-12 anni". */
export function childBandsText(rules: HotelAgeRules) {
  return (rules.children ?? []).map((rule) => `${rule.position}° bambino ${rule.ageBands.map((band) => `${band.minAge}–${band.maxAge}`).join(" o ")} anni`).join("; ");
}

/** Opzioni separate: quelle adatte agli ospiti e quelle escluse per occupazione (§9.4). */
export function splitOptions(options: StayOption[]) {
  return { fitting: options.filter((option) => option.reasonCode !== "occupancy"), excluded: options.filter((option) => option.reasonCode === "occupancy") };
}

/** Camere dello stesso tipo scelte più volte oltre le libere: la ricerca non lo verifica (§8.2, §9.7). */
export function overbookedTypes(chosen: (Pick<StayOption, "roomTypeId" | "availableRooms" | "status" | "name"> | null)[]) {
  const counts = new Map<number, { option: Pick<StayOption, "roomTypeId" | "availableRooms" | "status" | "name">; count: number }>();
  for (const option of chosen) if (option && option.status === "available") counts.set(option.roomTypeId, { option, count: (counts.get(option.roomTypeId)?.count ?? 0) + 1 });
  return [...counts.values()].filter(({ option, count }) => count > option.availableRooms).map(({ option, count }) => ({ name: option.name, requested: count, free: option.availableRooms }));
}
