"use client";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "./LanguageProvider";
import { translate } from "@/lib/localize";
import styles from "./TravelSearch.module.css";
type Option = { value: string; label: string; detail?: string };
export default function SearchAutocomplete({ label, name, options, value, onChange, loading = false, freeText = false, hideLabel = false, placeholder }: { label: string; name: string; options: Option[]; value: string; onChange: (value: string) => void; loading?: boolean; freeText?: boolean; hideLabel?: boolean; placeholder?: string }) {
  const locale = useLocale(); const t = (text: string) => translate(text, locale);
  const id = useId(); const root = useRef<HTMLDivElement>(null); const input = useRef<HTMLInputElement>(null); const menu = useRef<HTMLDivElement>(null);
  const [typed, setQuery] = useState<string | null>(null);
  const query = freeText ? value : typed ?? (options.find(option => option.value === value)?.label || value);
  const [open, setOpen] = useState(false); const [index, setIndex] = useState(0);
  const choosing = useRef(false);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 280 });
  const matches = options.filter(option => `${option.label} ${option.detail || ""}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())).slice(0, 10);
  useEffect(() => {
    if (!open) return;
    const measure = () => { const rect = root.current?.getBoundingClientRect(); if (rect) setPosition({ top: rect.bottom + 5, left: Math.max(12, Math.min(rect.left, innerWidth - Math.max(rect.width, 250) - 12)), width: Math.min(Math.max(rect.width, 250), innerWidth - 24) }); };
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) setOpen(false); };
    measure(); document.addEventListener("pointerdown", outside); window.addEventListener("scroll", measure, true); window.addEventListener("resize", measure);
    return () => { document.removeEventListener("pointerdown", outside); window.removeEventListener("scroll", measure, true); window.removeEventListener("resize", measure); };
  }, [open]);
  const choose = (option: Option) => { choosing.current = true; onChange(option.value); setQuery(null); setOpen(false); input.current?.focus(); choosing.current = false; };
  return <div ref={root} className={styles.autocomplete}><label className={hideLabel ? styles.hiddenLabel : undefined} htmlFor={id}>{t(label)}</label><input ref={input} id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-options`} aria-autocomplete="list" aria-activedescendant={open && matches[index] ? `${id}-${index}` : undefined} autoComplete="off" placeholder={t(placeholder ?? (label === "Destinazione" ? "Dove vuoi andare?" : "Nome hotel"))} value={query} onFocus={() => { if (!choosing.current) setOpen(true); }} onClick={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); setIndex(0); onChange(freeText ? event.target.value : ""); }} onKeyDown={(event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setIndex(current => Math.max(0, Math.min(matches.length - 1, current + (event.key === "ArrowDown" ? 1 : -1)))); }
      else if (event.key === "Enter" && open && matches[index]) { event.preventDefault(); choose(matches[index]); }
      else if (event.key === "Escape" || event.key === "Tab") setOpen(false);
    }} /><input type="hidden" name={name} value={value || (!freeText ? query : "")} />{open && createPortal(<div ref={menu} className={styles.suggestions} style={position} role="listbox" id={`${id}-options`} aria-label={t(label)}>{loading ? <p>{t("Caricamento…")}</p> : matches.length ? matches.map((option, i) => <button type="button" role="option" aria-selected={i === index} id={`${id}-${i}`} key={option.value} onPointerMove={() => setIndex(i)} onClick={() => choose(option)}><span aria-hidden="true">{freeText ? <svg viewBox="0 0 24 24"><path d="M4 19v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7M4 15h16M7 10V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v3" /></svg> : <svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>}</span><span><strong>{option.label}</strong>{option.detail && <small>{option.detail}</small>}</span></button>) : <p>{t(freeText ? "Scrivi il nome dell’hotel per cercare." : "Nessuna destinazione trovata.")}</p>}</div>, document.body)}</div>;
}
