"use client";
import { useState } from "react";
import { useLocale } from "./LanguageProvider";
import { localeCookie } from "@/lib/locale";
import styles from "./LanguagePicker.module.css";
export default function LanguagePicker() {
  const locale = useLocale();
  const [changing, setChanging] = useState(false);
  return <label className={styles.picker}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg><span className={styles.sr}>Lingua / Language</span><select aria-label="Lingua / Language" value={locale} disabled={changing} onChange={(event) => { setChanging(true); document.cookie = `${localeCookie}=${event.target.value};path=/;max-age=31536000;SameSite=Lax${location.protocol === "https:" ? ";Secure" : ""}`; window.location.reload(); }}><option value="it">IT</option><option value="en">EN</option></select></label>;
}
