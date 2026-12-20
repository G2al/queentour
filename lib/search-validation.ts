// Controlli della ricerca prima di chiamare il backend, con messaggi comprensibili (niente "after:today").
// Funzioni di data locali: il modulo resta senza import, così lo usano sia Next sia i test di Node.
const DAY = 86_400_000;
const time = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const isIsoDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(time(value)) && new Date(time(value)).toISOString().slice(0, 10) === value;
const nightsBetween = (start: string, end: string) => Math.round((time(end) - time(start)) / DAY);
const shiftDays = (iso: string, days: number) => new Date(time(iso) + days * DAY).toISOString().slice(0, 10);

export const MAX_SEARCH_NIGHTS = 30;

export type DateCheck = { ok: true } | { ok: false; field: "check_in" | "check_out"; message: string };

/** Date di una ricerca hotel: arrivo da domani, partenza dopo l'arrivo, al massimo 30 notti (§1.2). */
export function checkSearchDates(checkIn: string | undefined, checkOut: string | undefined, today: string, maxNights = MAX_SEARCH_NIGHTS): DateCheck {
  if (!checkIn && !checkOut) return { ok: true };
  if (!checkIn || !isIsoDate(checkIn)) return { ok: false, field: "check_in", message: "Scegli la data di arrivo." };
  if (!checkOut || !isIsoDate(checkOut)) return { ok: false, field: "check_out", message: "Scegli anche la data di partenza." };
  if (checkIn <= today) return { ok: false, field: "check_in", message: checkIn < today ? "La data di arrivo è già passata: scegli un giorno da domani in poi." : "Per oggi non si può più prenotare online: scegli un arrivo da domani in poi." };
  if (checkOut <= checkIn) return { ok: false, field: "check_out", message: "La partenza deve essere almeno un giorno dopo l’arrivo." };
  if (nightsBetween(checkIn, checkOut) > maxNights) return { ok: false, field: "check_out", message: `Puoi cercare soggiorni fino a ${maxNights} notti: scegli una partenza entro il ${shiftDays(checkIn, maxNights).split("-").reverse().join("/")}.` };
  return { ok: true };
}

/**
 * Errori di validazione del backend (422) in frasi per il cliente, uno per argomento.
 * I messaggi di Laravel citano i nomi dei campi e regole come "today": non vanno mostrati così.
 */
export function friendlySearchErrors(errors: Record<string, string[] | string> | undefined | null): string[] {
  const messages = new Set<string>();
  for (const field of Object.keys(errors ?? {})) {
    if (field === "check_in") messages.add("Controlla la data di arrivo: deve essere da domani in poi.");
    else if (field === "check_out") messages.add(`Controlla la data di partenza: il soggiorno può durare da 1 a ${MAX_SEARCH_NIGHTS} notti.`);
    else if (field.startsWith("rooms")) messages.add("Controlla camere e ospiti: da 1 a 4 camere, almeno un adulto per camera e l’età di ogni bambino.");
    else if (field === "destination") messages.add("La destinazione scelta non è disponibile.");
    else if (field === "stars") messages.add("Il filtro delle stelle non è valido.");
    else messages.add("Alcuni dati della ricerca non sono validi: controllali e riprova.");
  }
  return [...messages];
}
