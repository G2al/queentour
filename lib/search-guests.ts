export type SearchRoom = { adults: number; children: (number | null)[] };
export const defaultSearchRooms = (): SearchRoom[] => [{ adults: 2, children: [] }];
export function parseSearchRooms(raw?: string): SearchRoom[] | null {
  if (!raw) return null;
  const rooms: unknown = JSON.parse(raw);
  if (!Array.isArray(rooms) || rooms.length < 1 || rooms.length > 4) throw new Error("Scegli da 1 a 4 camere.");
  return rooms.map((value: unknown) => {
    if (!value || typeof value !== "object" || !("adults" in value) || !("children" in value)) throw new Error("Controlla gli ospiti di ogni camera.");
    const { adults, children } = value;
    if (typeof adults !== "number" || !Number.isInteger(adults) || adults < 1 || adults > 4 || !Array.isArray(children) || adults + children.length > 4 || children.some(age => typeof age !== "number" || !Number.isInteger(age) || age < 0 || age > 120)) throw new Error("Ogni camera richiede almeno un adulto, massimo 4 ospiti e l’età di ogni bambino.");
    return { adults, children: [...children] as number[] };
  });
}
export function roomOccupants(room: SearchRoom) { return room.adults + room.children.length; }
export function fitsSearchRooms(capacities: number[], rooms: SearchRoom[]) {
  return rooms.every(room => capacities.some(capacity => capacity >= roomOccupants(room)));
}
