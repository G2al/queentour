"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SearchRoom } from "@/lib/search-guests";
import type { Settings } from "@/lib/booking-types";
import { roomOccupants } from "@/lib/search-guests";
import { useResource } from "./booking/useResources";
import { useLocale } from "./LanguageProvider";
import { localize } from "@/lib/localize";
import CustomSelect from "./CustomSelect";
import styles from "./GuestSelector.module.css";
export default function GuestSelector({ rooms, onChange, open, onOpenChange, error }: { rooms: SearchRoom[]; onChange: (rooms: SearchRoom[]) => void; open: boolean; onOpenChange: (open: boolean) => void; error: boolean }) {
  const locale = useLocale(); const id = useId(); const trigger = useRef<HTMLButtonElement>(null); const panel = useRef<HTMLDivElement>(null);
  const settings = useResource<Settings>("settings");
  const [position, setPosition] = useState({ top: 0, left: 0, width: 360, maxHeight: 500 });
  useEffect(() => {
    if (!open) return;
    const measure = () => { const rect = trigger.current?.getBoundingClientRect(); if (!rect) return; const width = Math.min(380, innerWidth - 24); const top = Math.min(rect.bottom + 8, innerHeight - 190); setPosition({ top, left: Math.max(12, Math.min(rect.left, innerWidth - width - 12)), width, maxHeight: innerHeight - top - 15 }); };
    const outside = (event: PointerEvent) => { const target = event.target as Element; if (!trigger.current?.contains(target) && !panel.current?.contains(target) && !target.closest?.('[role="listbox"]')) onOpenChange(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { onOpenChange(false); trigger.current?.focus(); } };
    const frame = requestAnimationFrame(() => { measure(); panel.current?.focus({ preventScroll: true }); });
    window.addEventListener("resize", measure); window.addEventListener("scroll", measure, true); document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open, onOpenChange]);
  const guests = rooms.reduce((sum, room) => sum + roomOccupants(room), 0);
  const update = (index: number, room: SearchRoom) => onChange(rooms.map((value, i) => i === index ? room : value));
  const counter = (label: string, count: number, min: number, max: number, change: (next: number) => void) => <div className={styles.counter}><span>{label}</span><div><button type="button" aria-label={`${label} −`} disabled={count <= min} onClick={() => change(count - 1)}>−</button><output>{count}</output><button type="button" aria-label={`${label} +`} disabled={count >= max} onClick={() => change(count + 1)}>+</button></div></div>;
  return localize(<div className={styles.root} data-guest-selector><span className={styles.label}>Camere e ospiti</span><button ref={trigger} className={styles.trigger} type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={() => onOpenChange(!open)}><span>⌂ {rooms.length} {rooms.length === 1 ? "camera" : "camere"} · {guests} {guests === 1 ? "ospite" : "ospiti"}</span><span aria-hidden="true">⌄</span></button><input type="hidden" name="rooms" value={JSON.stringify(rooms)} />{open && createPortal(<div ref={panel} tabIndex={-1} role="dialog" aria-label="Numero di camere e ospiti" id={id} className={styles.panel} style={position}><header><strong>Numero di camere e ospiti</strong><button type="button" aria-label="Chiudi ospiti" onClick={() => { onOpenChange(false); trigger.current?.focus(); }}>×</button></header>
    {counter("Camere", rooms.length, 1, 4, count => onChange(count > rooms.length ? [...rooms, { adults: 2, children: [] }] : rooms.slice(0, count)))}
    {rooms.map((room, index) => <section key={index} className={styles.room}><h3>Camera {index + 1}</h3><div className={styles.counters}>{counter(settings.data ? `Adulti (${settings.data.child_max_age + 1}+)` : "Adulti", room.adults, 1, 4 - room.children.length, adults => update(index, { ...room, adults }))}{counter("Bambini", room.children.length, 0, settings.data ? 4 - room.adults : 0, count => update(index, { ...room, children: count > room.children.length ? [...room.children, null] : room.children.slice(0, count) }))}</div>{room.children.length > 0 && <div className={styles.ages}><p>Età dei bambini alla data del viaggio</p>{room.children.map((age, child) => <div key={child}><span>Bambino {child + 1}</span><CustomSelect label={`Età bambino ${child + 1}`} value={age == null ? "" : String(age)} onChange={value => update(index, { ...room, children: room.children.map((current, position) => position === child ? value === "" ? null : Number(value) : current) })} options={[{ value: "", label: "Seleziona età" }, ...Array.from({ length: (settings.data?.child_max_age || 0) + 1 }, (_, value) => ({ value: String(value), label: `${value} ${value === 1 ? "anno" : "anni"}` }))]} /></div>)}</div>}</section>)}
    <p className={styles.hint}>Massimo 4 ospiti per camera, con almeno un adulto. Le date di nascita saranno richieste nella prenotazione.</p>{settings.error && <p className={styles.error}>{settings.error}<button type="button" onClick={settings.retry}>Riprova</button></p>}{error && rooms.some(room => room.children.includes(null)) && <p className={styles.error} role="alert">Seleziona l’età di ogni bambino.</p>}<button type="button" className={styles.done} disabled={rooms.some(room => room.children.includes(null))} onClick={() => { if (rooms.every(room => !room.children.includes(null))) { onOpenChange(false); trigger.current?.focus(); } }}>Fatto</button>
  </div>, document.body)}</div>, locale);
}
