// Calendario: date come stringhe YYYY-MM-DD, calcoli in UTC per non dipendere dal fuso del browser.

const DAY = 86_400_000;
const parse = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const format = (time: number) => new Date(time).toISOString().slice(0, 10);

export function isIsoDate(value: string | null | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(parse(value)) && format(parse(value)) === value;
}
export function shiftDays(iso: string, days: number) { return format(parse(iso) + days * DAY); }
export function nightsBetween(start: string, end: string) { return Math.round((parse(end) - parse(start)) / DAY); }
/** Primo giorno del mese, spostato di `months` mesi. */
export function monthStart(iso: string, months = 0) {
  const [year, month] = iso.split("-").map(Number);
  return format(Date.UTC(year, month - 1 + months, 1));
}

/** Settimane del mese a partire dal lunedì: null nei giorni che appartengono ai mesi vicini. */
export function monthWeeks(firstOfMonth: string): (string | null)[][] {
  const [year, month] = firstOfMonth.split("-").map(Number);
  const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length }, (_, index) => format(Date.UTC(year, month - 1, index + 1)))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

const formatter = (locale: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "it-IT", { timeZone: "UTC", ...options });
/** "gio 13 gen" */
export function shortDate(iso: string, locale = "it") { return formatter(locale, { weekday: "short", day: "numeric", month: "short" }).format(parse(iso)).replace(/\./g, ""); }
/** "gennaio 2027" */
export function monthTitle(firstOfMonth: string, locale = "it") { return formatter(locale, { month: "long", year: "numeric" }).format(parse(firstOfMonth)); }
/** "giovedì 13 gennaio 2027", per lettori di schermo. */
export function longDate(iso: string, locale = "it") { return formatter(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(parse(iso)); }
