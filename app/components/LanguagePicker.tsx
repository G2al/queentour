"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "./LanguageProvider";
import { localeCookie } from "@/lib/locale";
import styles from "./LanguagePicker.module.css";

const languages = [
  { value: "it", code: "IT", name: "Italiano" },
  { value: "en", code: "EN", name: "English" },
] as const;

// Bandiere in SVG: le emoji delle bandiere su Windows non vengono disegnate.
function Flag({ value }: { value: string }) {
  const clip = `uk-${useId().replace(/:/g, "")}`;
  if (value === "it") return <svg className={styles.flag} viewBox="0 0 30 20" aria-hidden="true"><path fill="#009246" d="M0 0h10v20H0z" /><path fill="#fff" d="M10 0h10v20H10z" /><path fill="#ce2b37" d="M20 0h10v20H20z" /></svg>;
  return <svg className={styles.flag} viewBox="0 0 60 30" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><clipPath id={clip}><path d="M30 15h30v15zv15H0zH0V0zV0h30z" /></clipPath><path fill="#012169" d="M0 0v30h60V0z" /><path stroke="#fff" strokeWidth="6" d="m0 0 60 30m0-30L0 30" /><path stroke="#C8102E" strokeWidth="4" d="m0 0 60 30m0-30L0 30" clipPath={`url(#${clip})`} /><path stroke="#fff" strokeWidth="10" d="M30 0v30M0 15h60" /><path stroke="#C8102E" strokeWidth="6" d="M30 0v30M0 15h60" /></svg>;
}

function switchLanguage(value: string) {
  document.cookie = `${localeCookie}=${value};path=/;max-age=31536000;SameSite=Lax${location.protocol === "https:" ? ";Secure" : ""}`;
  window.location.reload();
}

export default function LanguagePicker() {
  const locale = useLocale();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [changing, setChanging] = useState(false);
  const current = languages.find(language => language.value === locale) ?? languages[0];

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); root.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, [open]);

  const choose = (value: string) => {
    setOpen(false);
    if (value === locale) return;
    setChanging(true);
    switchLanguage(value);
  };

  return <div ref={root} className={styles.picker}>
    <button type="button" className={styles.trigger} aria-haspopup="true" aria-expanded={open} aria-controls={`${id}-menu`} aria-label={`Lingua / Language: ${current.name}`} disabled={changing} onClick={() => setOpen(value => !value)}>
      <Flag value={current.value} /><span>{current.code}</span><svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
    </button>
    {open && <ul id={`${id}-menu`} className={styles.menu} aria-label="Lingua / Language">
      {languages.map(language => <li key={language.value}><button type="button" lang={language.value} aria-current={language.value === locale ? "true" : undefined} onClick={() => choose(language.value)}><Flag value={language.value} /><span>{language.name}</span>{language.value === locale && <svg className={styles.check} viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>}</button></li>)}
    </ul>}
  </div>;
}
