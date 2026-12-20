/**
 * Fa spazio a un pannello che si apre sotto un campo (calendario, ospiti):
 * se il pannello uscirebbe dallo schermo, la pagina scorre quanto basta,
 * senza mai nascondere il campo sotto l'header fisso.
 * Restituisce i pixel scorsi (0 se il pannello stava già tutto sullo schermo).
 */
export function revealBelow(trigger: HTMLElement, panelHeight: number, gap = 8) {
  const rect = trigger.getBoundingClientRect();
  const header = document.querySelector("header")?.getBoundingClientRect();
  const headerBottom = header ? Math.max(0, header.bottom) : 0;
  const overflow = rect.bottom + gap + panelHeight + 16 - window.innerHeight;
  if (overflow <= 0) return 0;
  // Resta visibile anche l'etichetta sopra il campo (circa 28px).
  const room = Math.max(0, rect.top - headerBottom - 40);
  const by = Math.min(overflow, room);
  if (by <= 0) return 0;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: by, behavior: reduce ? "auto" : "smooth" });
  return by;
}
