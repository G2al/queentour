// Opzioni condivise dei moduli di ricerca.

/** Stelle minime dell'hotel (§9.5): "4 stelle e più" include i 5 stelle. Vuoto = qualsiasi. */
export const STAR_OPTIONS = [
  { value: "", label: "Tutte le stelle" },
  { value: "5", label: "5 stelle", stars: 5 },
  { value: "4", label: "4 stelle e più", stars: 4 },
  { value: "3", label: "3 stelle e più", stars: 3 },
  { value: "2", label: "2 stelle e più", stars: 2 },
];
