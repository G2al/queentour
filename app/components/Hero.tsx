"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";


import Image from "next/image";
import { PointerEvent, useEffect, useRef, useState } from "react";
import type { PackageFilters } from "@/app/data/travelPackages";
import TravelSearch from "./TravelSearch";
import styles from "./Hero.module.css";

export default function Hero({ filterOptions }: { filterOptions: PackageFilters | null }) {
  const renderLocale = useRenderLocale();
  const heroRef = useRef<HTMLElement>(null);
  const [service, setService] = useState("");

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const updateScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = hero.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, -rect.top / Math.max(rect.height, 1)));
        hero.style.setProperty("--hero-scroll-y", `${progress * 62}px`);
      });
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", updateScroll); };
  }, []);

  const moveScene = (event: PointerEvent<HTMLElement>) => {
    const hero = heroRef.current;
    if (!hero || event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    hero.style.setProperty("--hero-x", `${x * -18}px`);
    hero.style.setProperty("--hero-pointer-y", `${y * -12}px`);
    hero.style.setProperty("--glow-x", `${(x + .5) * 100}%`);
    hero.style.setProperty("--glow-y", `${(y + .5) * 100}%`);
  };

  return localize((
    <section className={styles.hero} aria-labelledby="hero-title" ref={heroRef} onPointerMove={moveScene} onPointerLeave={() => {
      heroRef.current?.style.setProperty("--hero-x", "0px");
      heroRef.current?.style.setProperty("--hero-pointer-y", "0px");
    }}>
      <div className={styles.coverLayer} aria-hidden="true"><Image className={styles.cover} src="/images/egypt-hurghada-hero.png" alt="" fill priority sizes="(max-width: 1280px) 110vw, 1750px" /></div>
      <div className={styles.atmosphere} aria-hidden="true" />
      <div className={styles.pointerGlow} aria-hidden="true" />
      <div className={styles.sun} aria-hidden="true" />
      <svg className={styles.route} viewBox="0 0 520 190" aria-hidden="true"><path d="M18 158C104 50 236 206 354 76c52-57 101-53 150-38" /><circle cx="18" cy="158" r="5" /><circle cx="504" cy="38" r="6" /></svg>
      <svg className={styles.waves} viewBox="0 0 2880 160" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 70Q180 5 360 70T720 70T1080 70T1440 70T1800 70T2160 70T2520 70T2880 70V160H0Z" />
        <path d="M0 100Q180 40 360 100T720 100T1080 100T1440 100T1800 100T2160 100T2520 100T2880 100V160H0Z" />
        <path d="M0 125Q180 75 360 125T720 125T1080 125T1440 125T1800 125T2160 125T2520 125T2880 125V160H0Z" />
      </svg>

      <div className={styles.searchCard}>
        <div className={styles.heading}><span className={styles.eyebrow}>Queen Travel · Egitto</span><h1 id="hero-title">Il tuo prossimo viaggio, da qui.</h1></div>
        <TravelSearch filterOptions={filterOptions} />
      </div>
    </section>
  ), renderLocale);
}
