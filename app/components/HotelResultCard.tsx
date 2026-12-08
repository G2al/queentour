"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { TravelPackage } from "@/app/data/travelPackages";
import PackagePrice from "./booking/PackagePrice";
import OfferFeatures from "./booking/OfferFeatures";
import { parseSearchRooms, roomOccupants } from "@/lib/search-guests";
import { money } from "@/lib/format";
import styles from "./HotelResultCard.module.css";
export default function HotelResultCard({ product, arrival, departure, guests }: { product: TravelPackage; arrival?: string; departure?: string; guests?: string }) {
  const renderLocale = useRenderLocale();
  const [image, setImage] = useState(0); const [expanded, setExpanded] = useState(false); const dialog = useRef<HTMLDialogElement>(null);
  const photos = [...new Set([product.image, ...(product.gallery || []), ...(product.hotel?.images || [])])].filter(Boolean);
  const searchRooms = parseSearchRooms(guests);
  const rooms = (product.hotel?.roomTypes || []).filter(room => !searchRooms || searchRooms.every(guestRoom => room.maxOccupancy >= roomOccupants(guestRoom)));
  const link = (room?: number) => { const query = new URLSearchParams(); if (arrival) query.set("check_in", arrival); if (departure) query.set("check_out", departure); if (room) query.set("room_type", String(room)); if (guests) query.set("rooms", guests); return `/pacchetti/${product.slug}${query.size ? `?${query}` : ""}#prenota`; };
  const move = (direction: number) => setImage(current => (current + direction + photos.length) % photos.length);
  return localize(<article className={styles.card}>
    <div className={styles.main}>
      <div className={styles.photo}><button type="button" className={styles.openPhoto} onClick={() => dialog.current?.showModal()} aria-label={`Foto · ${product.hotel?.name || product.title}`}><Image src={photos[image]} alt={product.hotel?.name || product.title} fill sizes="(max-width:750px) 90vw, 330px" /></button><span className={styles.photoCount}>{image + 1} / {photos.length}</span>{photos.length > 1 && <><button type="button" className={`${styles.arrow} ${styles.prev}`} aria-label="Foto precedente" onClick={() => move(-1)}>‹</button><button type="button" className={`${styles.arrow} ${styles.next}`} aria-label="Foto successiva" onClick={() => move(1)}>›</button></>}</div>
      <div className={styles.info}><span className={styles.offer}>{product.type}</span><h2><Link href={`/pacchetti/${product.slug}`}>{product.hotel?.name || product.title}</Link></h2>{product.hotel?.stars && <span className={styles.stars} aria-label={`${product.hotel.stars} stelle`}>{"★".repeat(Math.min(5, product.hotel.stars))}</span>}<p className={styles.location}>⌖ {product.destination}, {product.country}</p><OfferFeatures product={product} /><p className={styles.description}>{product.description}</p><ul className={styles.amenities}>{(product.hotel?.amenities || product.highlights).slice(0, 4).map(amenity => <li key={amenity}>✓ {amenity}</li>)}</ul><button className={styles.galleryLink} type="button" onClick={() => dialog.current?.showModal()}>Visualizza le foto</button></div>
      <div className={styles.price}><PackagePrice product={product} /><Link href={link()} className={styles.book}>Prenota →</Link></div>
    </div>
    {!!rooms.length && <div className={styles.rooms}>{(expanded ? rooms : rooms.slice(0, 2)).map(room => <div className={styles.room} key={room.id}><div><strong>{room.name}</strong><span>Fino a {room.maxOccupancy} ospiti</span></div><div><span>✓ {product.board || "Solo soggiorno"}</span><small>{room.description}</small></div><div className={styles.roomPrice}><span>{room.supplementPerNight > 0 ? `+ ${money(room.supplementPerNight, product.currency)}` : "Quota base"}</span><small>{room.supplementPerNight > 0 ? "a persona a notte" : "Vedi quota dell’offerta"}</small></div><Link href={link(room.id)} className={styles.roomBook}>Prenota</Link></div>)}{rooms.length > 2 && <button className={styles.expand} type="button" onClick={() => setExpanded(current => !current)} aria-expanded={expanded}>{expanded ? "Mostra meno opzioni" : "Visualizza tutte le opzioni"} {expanded ? "↑" : "→"}</button>}<p className={styles.note}>Il totale viene verificato scegliendo date e viaggiatori nella prenotazione.</p></div>}
    <dialog ref={dialog} className={styles.dialog} onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}><div className={styles.dialogHeader}><strong>{product.hotel?.name || product.title}</strong><button type="button" aria-label="Chiudi foto" onClick={() => dialog.current?.close()}>×</button></div><div className={styles.largePhoto}><Image src={photos[image]} alt={product.hotel?.name || product.title} fill sizes="90vw" />{photos.length > 1 && <><button type="button" className={`${styles.arrow} ${styles.prev}`} aria-label="Foto precedente" onClick={() => move(-1)}>‹</button><button type="button" className={`${styles.arrow} ${styles.next}`} aria-label="Foto successiva" onClick={() => move(1)}>›</button></>}</div><p className={styles.counter}>{image + 1} / {photos.length}</p></dialog>
  </article>, renderLocale);
}
