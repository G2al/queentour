"use client";
import { useState } from "react";
import styles from "./area.module.css";

/** Campo password con l'occhio per mostrarla o nasconderla. */
export default function PasswordInput({ name, autoComplete, required }: { name: string; autoComplete?: string; required?: boolean }) {
  const [visible, setVisible] = useState(false);
  return <span className={styles.passwordWrap}>
    <input name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} required={required} spellCheck={false} autoCapitalize="off" />
    <button type="button" className={styles.passwordToggle} onClick={() => setVisible((value) => !value)} aria-label={visible ? "Nascondi password" : "Mostra password"} aria-pressed={visible}>
      {visible
        ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.4A9.7 9.7 0 0 1 12 5c5 0 8.5 4.3 9.5 7-.4 1.1-1.2 2.4-2.3 3.6M6.3 6.6C4.4 7.9 3.1 9.8 2.5 12c1 2.7 4.5 7 9.5 7 1.7 0 3.2-.5 4.5-1.2" /></svg>
        : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12C3.5 9.3 7 5 12 5s8.5 4.3 9.5 7c-1 2.7-4.5 7-9.5 7s-8.5-4.3-9.5-7Z" /><circle cx="12" cy="12" r="3" /></svg>}
    </button>
  </span>;
}
