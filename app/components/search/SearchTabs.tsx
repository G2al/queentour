"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import { KeyboardEvent, useId, useRef } from "react";
import { useSearchParams } from "next/navigation";
import type { PackageFilters } from "@/app/data/travelPackages";
import { SEARCH_TABS, searchTab, type SearchIcon, type SearchTabId } from "@/lib/search-tabs";
import type { SearchValues } from "../TravelSearch";
import { SEARCH_FORMS } from "./forms";
import styles from "./search.module.css";

const icons: Record<SearchIcon, React.ReactNode> = {
  bed: <path d="M3 19v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 15h18M7 9V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2" />,
  "plane-bed": <><rect x="4" y="7" width="16" height="13" rx="2.5" /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M4 12.5h16M9 20v1M15 20v1" /></>,
  plane: <path d="M10.5 3.5c.6-.7 1.6-.7 2.1 0 .3.4.4.9.4 1.4v4.3l7 4.1v2l-7-2.1v3.9l2 1.5v1.6l-3-.9-3 .9v-1.6l2-1.5v-3.9l-7 2.1v-2l7-4.1V4.9c0-.5.2-1 .5-1.4Z" />,
  car: <><path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM5 11h14" /><circle cx="7.5" cy="19" r="1.2" /><circle cx="16.5" cy="19" r="1.2" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>,
};

/**
 * Riquadro di ricerca a schede (Hotel, Pacchetti volo + hotel, Volo, Transfer, Escursioni).
 * La scheda scelta sta nell'URL (?tab=…): si può condividere il link e il tasto "indietro" la ripristina.
 */
export default function SearchTabs({ filterOptions, initial = {}, compact = false, defaultTab }: { filterOptions: PackageFilters | null; initial?: SearchValues; compact?: boolean; defaultTab?: SearchTabId }) {
  const renderLocale = useRenderLocale();
  const params = useSearchParams();
  const id = useId();
  const tabsRef = useRef<HTMLDivElement>(null);
  const current = searchTab(params.get("tab") ?? defaultTab);
  const Form = SEARCH_FORMS[current.id];

  const select = (tab: SearchTabId) => {
    if (tab === current.id) return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    // pushState: Next aggiorna useSearchParams senza ricaricare la pagina, e "indietro" torna alla scheda precedente.
    window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = SEARCH_TABS.findIndex((tab) => tab.id === current.id);
    const next = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? SEARCH_TABS.length - 1 : null;
    if (next == null) return;
    event.preventDefault();
    const tab = SEARCH_TABS[(next + SEARCH_TABS.length) % SEARCH_TABS.length];
    select(tab.id);
    tabsRef.current?.querySelector<HTMLButtonElement>(`[data-tab="${tab.id}"]`)?.focus();
  };

  return localize(<div className={styles.tabsSearch}>
    <div ref={tabsRef} className={styles.tabs} role="tablist" aria-label="Cosa vuoi cercare" onKeyDown={onKeyDown}>
      {SEARCH_TABS.map((tab) => {
        const selected = tab.id === current.id;
        return <button key={tab.id} type="button" role="tab" data-tab={tab.id} id={`${id}-${tab.id}`} aria-selected={selected} aria-controls={`${id}-panel`} tabIndex={selected ? 0 : -1} data-soon={!tab.active} className={styles.tab} onClick={() => select(tab.id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{icons[tab.icon]}</svg>
          <span>{tab.label}</span>
          {!tab.active && <small>Presto disponibile</small>}
        </button>;
      })}
    </div>
    <div role="tabpanel" className={styles.panel} id={`${id}-panel`} aria-labelledby={`${id}-${current.id}`}>
      <Form key={current.id} tab={current} filterOptions={filterOptions} initial={initial} compact={compact} />
    </div>
  </div>, renderLocale);
}
