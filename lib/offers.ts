import type { BookingMode, TravelPackage } from "../app/data/travelPackages.ts";

export function isStayOffer(product: Pick<TravelPackage, "typeKey">) {
  return ["hotel_only", "flight_hotel", "full_package"].includes(product.typeKey);
}

export function offerModes(product: Pick<TravelPackage, "typeKey" | "bookingModes" | "flightOptional">): BookingMode[] {
  const allowed: BookingMode[] = product.typeKey === "hotel_only"
    ? product.flightOptional ? ["hotel_only", "flight_hotel"] : ["hotel_only"]
    : product.typeKey === "flight_hotel" || product.typeKey === "full_package"
      ? ["flight_hotel"] : [product.typeKey];
  return allowed.filter((mode) => product.bookingModes?.includes(mode));
}

export function offerPriceCaption(product: Pick<TravelPackage, "priceBasis" | "flightIncluded" | "transferIncluded" | "nights">): string {
  switch (product.priceBasis) {
    case "per_night": return "a notte";
    case "per_person": return product.flightIncluded
      ? `a persona · hotel + volo per ${product.nights} ${product.nights === 1 ? "notte" : "notti"}${product.transferIncluded ? " · transfer incluso" : ""}`
      : "a persona";
    case "per_service": return "a servizio";
  }
}

export function offerDuration(product: Pick<TravelPackage, "typeKey" | "nights" | "days">): string {
  if (product.typeKey === "hotel_only") return product.nights > 1 ? `Minimo ${product.nights} notti` : "Scegli tu le date";
  return product.days === 1 ? "Esperienza giornaliera" : `${product.days} giorni / ${product.nights} ${product.nights === 1 ? "notte" : "notti"}`;
}

function list<T>(value: T[] | null | undefined): T[] { return Array.isArray(value) ? value : []; }

/**
 * Il backend può mandare null o liste mancanti per i campi facoltativi (es. pacchetti Solo Land
 * creati in automatico dal listino: niente foto, descrizioni, servizi). Le liste diventano [],
 * le stringhe restano null e vanno controllate dove si usano.
 */
export function normalizePackage(product: TravelPackage): TravelPackage {
  return {
    ...product,
    gallery: list(product.gallery), months: list(product.months), departures: list(product.departures),
    highlights: list(product.highlights), included: list(product.included), excluded: list(product.excluded),
    itinerary: list(product.itinerary), bookingModes: list(product.bookingModes), periods: list(product.periods),
    hotel: product.hotel ? { ...product.hotel, amenities: list(product.hotel.amenities), images: list(product.hotel.images), roomTypes: list(product.hotel.roomTypes) } : null,
  };
}

/** Prima foto disponibile del pacchetto, o null se non ce n'è nessuna. */
export function packageCover(product: Pick<TravelPackage, "image" | "gallery" | "hotel">) {
  return product.image || product.gallery?.[0] || product.hotel?.images?.[0] || null;
}
