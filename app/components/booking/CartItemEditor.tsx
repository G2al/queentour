"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import type { StoredItem } from "@/lib/booking-types";
import type { TravelPackage } from "@/app/data/travelPackages";
import { useMemo } from "react";
import { normalizePackage } from "@/lib/offers";
import { useResource } from "./useResources";
import BookingConfigurator from "./BookingConfigurator";
import StayConfigurator from "./StayConfigurator";
import styles from "./booking.module.css";

export default function CartItemEditor({ entry, onClose }: { entry: StoredItem; onClose: () => void }) {
  const renderLocale = useRenderLocale();
  const resource = useResource<TravelPackage>(`packages/${encodeURIComponent(entry.product.slug)}`);
  const data = useMemo(() => resource.data ? normalizePackage(resource.data) : null, [resource.data]);
  const product = { ...resource, data };
  return localize(<section className={styles.panel}><div className={styles.row}><h2>Modifica {entry.product.title}</h2><button type="button" onClick={onClose} className={styles.secondary}>Chiudi</button></div>{product.error ? <div className={styles.error}>{product.error}<button type="button" onClick={product.retry} className={styles.secondary}>Riprova</button></div> : product.data ? (product.data.pricing === "rate_sheet" ? <StayConfigurator product={product.data} editing={entry} onSaved={onClose} /> : <BookingConfigurator product={product.data} editing={entry} onSaved={onClose} />) : <p className={styles.loading}>Caricamento disponibilità aggiornata…</p>}</section>, renderLocale);
}
