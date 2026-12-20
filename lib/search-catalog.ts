import "server-only";
import { ApiError, getPackage, getPackages, type PackageQuery } from "./api";
import type { TravelPackage } from "@/app/data/travelPackages";
import { parseSearchRooms, fitsSearchRooms } from "./search-guests";
import { addDays } from "./format";
export type SearchQuery = PackageQuery & { check_in?: string; check_out?: string; stars?: string; rooms?: string; mode?: string; month?: string };
/** Scheda "Pacchetti volo + hotel": partenza nel mese scelto (YYYY-MM), dal volo o dai periodi del pacchetto. */
function departsInMonth(product: TravelPackage, month?: string) {
  if (!month) return true;
  const start = `${month}-01`; const end = `${month}-31`;
  if (product.flights?.length) return product.flights.some((flight) => flight.seatsAvailable > 0 && flight.outboundDate >= start && flight.outboundDate <= end);
  return (product.periods || []).some((period) => period.startDate <= end && period.endDate >= start);
}
export function validSearchDates(start?: string, end?: string) {
  const iso = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  return !!start && !!end && iso(start) && iso(end) && end > start;
}
function matchesDates(product: TravelPackage, start?: string, end?: string) {
  if (!start) return true;
  if (product.validFrom && start < product.validFrom || product.validTo && (end || start) > product.validTo) return false;
  if (product.flightIncluded) return (product.flights || []).some(flight => flight.seatsAvailable > 0 && flight.outboundDate === start && (!end || flight.returnDate === end));
  if (product.category === "stay" && end && end < addDays(start, product.minNights || 1)) return false;
  if (!product.periods?.length) return false;
  let date = start; const last = product.category === "stay" && end ? end : addDays(start, 1);
  // This checks price periods, not live room availability. The configurator verifies inventory.
  while (date < last) { if (!product.periods.some(period => period.startDate <= date && period.endDate >= date)) return false; date = addDays(date, 1); }
  return true;
}
export async function searchCatalog(params: SearchQuery, token?: string | null) {
  const { check_in, check_out, stars, rooms: roomQuery, mode, month, ...query } = params;
  if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new ApiError(422, { message: "Scegli un mese di partenza valido." });
  if (stars && !/^[1-5]$/.test(stars)) throw new ApiError(422, { message: "Seleziona un numero di stelle valido." });
  let rooms;
  try { rooms = parseSearchRooms(roomQuery); } catch { throw new ApiError(422, { message: "Controlla camere, ospiti ed età dei bambini.", errors: { rooms: ["Scegli da 1 a 4 camere, almeno un adulto e massimo 4 ospiti per camera."] } }); }
  if ((check_in || check_out) && (!validSearchDates(check_in, check_out) || (Date.parse(check_out!) - Date.parse(check_in!)) / 86400000 > 365)) {
    throw new ApiError(422, { message: "Scegli una data di partenza successiva all’arrivo, entro un anno.", errors: { check_out: ["Controlla le date della ricerca."] } });
  }
  const result = await getPackages({ ...query, date: check_in || query.date, per_page: 100 }, token);
  const details: TravelPackage[] = [];
  for (let offset = 0; offset < result.data.length; offset += 6) {
    const chunk = await Promise.all(result.data.slice(offset, offset + 6).map(item => getPackage(item.slug, token)));
    details.push(...chunk);
  }
  const data = details.filter(product => (mode !== "flight_hotel" || product.bookingModes?.includes("flight_hotel")) && departsInMonth(product, month) && matchesDates(product, check_in, check_out) && (!stars || (product.hotel?.stars ?? 0) >= Number(stars)) && (!rooms || product.category !== "stay" || product.pricing === "rate_sheet" || fitsSearchRooms((product.hotel?.roomTypes || []).map(room => room.maxOccupancy), rooms)));
  return { ...result, data, meta: { ...result.meta, total: data.length, last_page: 1, current_page: 1, per_page: 100 } };
}
