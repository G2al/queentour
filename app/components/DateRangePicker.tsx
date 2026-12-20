"use client";
import type React from "react";
import { CSSProperties, KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { localize } from "@/lib/localize";
import { longDate, monthStart, monthTitle, monthWeeks, nightsBetween, shiftDays, shortDate } from "@/lib/calendar";
import { useLocale } from "./LanguageProvider";
import { revealBelow } from "@/lib/reveal";
import styles from "./DateRangePicker.module.css";

type Props = {
  checkIn: string; checkOut: string; onChange: (checkIn: string, checkOut: string) => void;
  min: string; maxNights?: number; disabled?: boolean; error?: string;
  open: boolean; onOpenChange: (open: boolean) => void;
  /** Nomi dei campi nascosti inviati dal modulo (GET). */
  names?: { checkIn: string; checkOut: string };
  /** Contenuto sulla riga dell'etichetta, a destra (es. "Non ho deciso le date"). */
  aside?: React.ReactNode;
  /** Testi del campo: per un volo "Andata e ritorno" con "Andata"/"Ritorno". */
  label?: string; startLabel?: string; endLabel?: string;
};

const WEEKDAYS = { it: ["L", "M", "M", "G", "V", "S", "D"], en: ["M", "T", "W", "T", "F", "S", "S"] };

/** Arrivo e partenza in un solo calendario: la fascia colorata unisce i giorni del soggiorno. */
export default function DateRangePicker({ checkIn, checkOut, onChange, min, maxNights = 30, disabled = false, error, open, onOpenChange, names, aside, label = "Date del soggiorno", startLabel = "Arrivo", endLabel = "Partenza" }: Props) {
  const locale = useLocale();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(() => monthStart(checkIn || min));
  const [focused, setFocused] = useState(checkIn || min);
  const [hover, setHover] = useState("");
  const [wide, setWide] = useState(true);
  const [position, setPosition] = useState<CSSProperties>({});
  const months = wide ? 2 : 1;
  const choosingEnd = !!checkIn && !checkOut;
  const lastCheckOut = choosingEnd ? shiftDays(checkIn, maxNights) : "";
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;

  // Sempre sotto il campo: se non c'è spazio la pagina scorre quanto basta (revealBelow).
  // Su telefono il calendario è un foglio a tutta larghezza dal basso.
  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const isWide = window.innerWidth > 720;
      setWide(isWide);
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect || !isWide) { setPosition({}); return; }
      const width = Math.min(680, window.innerWidth - 24);
      const top = rect.bottom + 8;
      setPosition({ top, left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)), width, maxHeight: Math.max(320, window.innerHeight - top - 12), overflowY: "auto" });
    };
    const outside = (event: PointerEvent) => { const target = event.target as Node; if (!panel.current?.contains(target) && !trigger.current?.contains(target)) onOpenChange(false); };
    measure();
    const frame = requestAnimationFrame(() => { if (window.innerWidth > 720 && trigger.current && panel.current) revealBelow(trigger.current, panel.current.scrollHeight); });
    window.addEventListener("resize", measure); window.addEventListener("scroll", measure, true); document.addEventListener("pointerdown", outside);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); document.removeEventListener("pointerdown", outside); };
  }, [open, onOpenChange]);

  // All'apertura il calendario parte dal mese dell'arrivo e mette il fuoco sul giorno scelto.
  const openCalendar = () => { const start = checkIn || min; setView(monthStart(start)); setFocused(checkOut || start); setHover(""); onOpenChange(true); };
  useEffect(() => { if (open) requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>("button[tabindex='0']")?.focus({ preventScroll: true })); }, [open, view]);

  const selectable = (day: string) => day >= min && (!choosingEnd || day <= checkIn || day <= lastCheckOut);
  const pick = (day: string) => {
    if (!selectable(day)) return;
    if (!checkIn || checkOut || day <= checkIn) { onChange(day, ""); setFocused(day); return; }
    onChange(checkIn, day);
    setFocused(day);
    window.setTimeout(() => { onOpenChange(false); trigger.current?.focus({ preventScroll: true }); }, 180);
  };
  const moveFocus = (day: string) => {
    if (day < min) return;
    setFocused(day);
    if (day < view) setView(monthStart(day));
    else if (day >= monthStart(view, months)) setView(monthStart(day, 1 - months));
    requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>(`button[data-day='${day}']`)?.focus({ preventScroll: true }));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in steps) { event.preventDefault(); moveFocus(shiftDays(focused, steps[event.key])); }
    else if (event.key === "PageUp" || event.key === "PageDown") { event.preventDefault(); const next = shiftDays(focused, event.key === "PageUp" ? -28 : 28); moveFocus(next < min ? min : next); }
    else if (event.key === "Escape") { event.preventDefault(); onOpenChange(false); trigger.current?.focus(); }
  };

  // Fascia: dal giorno di arrivo alla partenza scelta, o al giorno sotto il puntatore mentre si sceglie la partenza.
  const rangeEnd = checkOut || (choosingEnd && hover > checkIn && selectable(hover) ? hover : "");
  const dayState = (day: string) => ({
    start: day === checkIn, end: day === rangeEnd,
    inside: !!checkIn && !!rangeEnd && day > checkIn && day < rangeEnd,
    preview: !checkOut && !!rangeEnd,
  });

  const status = !checkIn ? "Scegli il giorno di arrivo" : !checkOut ? `Arrivo ${shortDate(checkIn, locale)} · ora scegli la partenza (massimo ${maxNights} notti)` : `${shortDate(checkIn, locale)} → ${shortDate(checkOut, locale)} · ${nights} ${nights === 1 ? "notte" : "notti"}`;
  const firstView = monthStart(min);

  return localize(<div className={styles.root} data-disabled={disabled}>
    <div className={styles.labelRow}><span className={styles.label} id={`${id}-label`}>{label}</span>{aside}</div>
    <button ref={trigger} type="button" className={styles.trigger} data-error={!!error} aria-haspopup="dialog" aria-expanded={open} aria-controls={`${id}-panel`} aria-labelledby={`${id}-label ${id}-value`} disabled={disabled} onClick={() => open ? onOpenChange(false) : openCalendar()}>
      <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
      <span className={styles.value} id={`${id}-value`}>
        {disabled ? <span className={styles.flexibleText}>Date flessibili</span> : <>
          <span className={styles.part}><small>{startLabel}</small><strong data-empty={!checkIn}>{checkIn ? shortDate(checkIn, locale) : "Aggiungi"}</strong></span>
          <span className={styles.arrow} aria-hidden="true">→</span>
          <span className={styles.part}><small>{endLabel}</small><strong data-empty={!checkOut}>{checkOut ? shortDate(checkOut, locale) : "Aggiungi"}</strong></span>
          {nights > 0 && <span className={styles.nights}>{nights} {nights === 1 ? "notte" : "notti"}</span>}
        </>}
      </span>
    </button>
    {error && <small className={styles.error} role="alert">{error}</small>}
    {names && !disabled && <><input type="hidden" name={names.checkIn} value={checkIn} /><input type="hidden" name={names.checkOut} value={checkOut} /></>}
    {open && !disabled && createPortal(<>
      {!wide && <div className={styles.backdrop} aria-hidden="true" />}
      <div ref={panel} id={`${id}-panel`} role="dialog" aria-label="Scegli le date del soggiorno" className={`${styles.panel} ${wide ? "" : styles.sheet}`} style={position} onKeyDown={onKeyDown} onMouseLeave={() => setHover("")}>
        <div className={styles.head}>
          <button type="button" className={styles.nav} aria-label="Mese precedente" disabled={view <= firstView} onClick={() => setView(monthStart(view, -1))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg></button>
          <p className={styles.status} aria-live="polite">{status}</p>
          <button type="button" className={styles.nav} aria-label="Mese successivo" onClick={() => setView(monthStart(view, 1))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></button>
        </div>
        <div className={styles.months}>
          {Array.from({ length: months }, (_, index) => monthStart(view, index)).map((month) => <div className={styles.month} key={month}>
            <p className={styles.monthTitle}>{monthTitle(month, locale)}</p>
            <div className={styles.grid} role="grid" aria-label={monthTitle(month, locale)}>
              <div className={styles.week} role="row">{WEEKDAYS[locale === "en" ? "en" : "it"].map((day, index) => <span className={styles.weekday} role="columnheader" key={index}>{day}</span>)}</div>
              {monthWeeks(month).map((week, row) => <div className={styles.week} role="row" key={row}>{week.map((day, column) => {
                if (!day) return <span className={styles.cell} role="gridcell" key={column} />;
                const state = dayState(day);
                const enabled = selectable(day);
                return <span className={styles.cell} role="gridcell" key={day} data-start={state.start} data-end={state.end && !!checkIn} data-band={state.inside ? "full" : state.start && rangeEnd ? "start" : state.end && checkIn ? "end" : undefined} data-preview={state.preview} aria-selected={state.start || (state.end && !!checkOut)}>
                  <button type="button" data-day={day} tabIndex={day === focused ? 0 : -1} disabled={!enabled} aria-label={`${longDate(day, locale)}${state.start ? ", arrivo" : ""}${day === checkOut ? ", partenza" : ""}`} onClick={() => pick(day)} onMouseEnter={() => setHover(day)} onFocus={() => { setFocused(day); setHover(day); }}>{Number(day.slice(8))}</button>
                </span>;
              })}</div>)}
            </div>
          </div>)}
        </div>
        <div className={styles.foot}>
          <button type="button" className={styles.clear} onClick={() => { onChange("", ""); setHover(""); }} disabled={!checkIn}>Cancella date</button>
          <button type="button" className={styles.done} onClick={() => { onOpenChange(false); trigger.current?.focus(); }}>{checkIn && checkOut ? "Fatto" : "Chiudi"}</button>
        </div>
      </div>
    </>, document.body)}
  </div>, locale);
}
