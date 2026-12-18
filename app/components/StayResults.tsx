import Image from "next/image";
import Link from "next/link";
import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import { money } from "@/lib/format";
import type { SearchRoom } from "@/lib/search-guests";
import type { StayHit, StaySearchOutcome } from "@/lib/stay-search";
import { cheapestOption, stayStatusLabel } from "@/lib/stays";
import { packageCover } from "@/lib/offers";
import styles from "./StayResults.module.css";

type Query = { destination?: string; check_in: string; check_out: string; rooms: SearchRoom[] };

export function roomSummary(room: SearchRoom) {
  const adults = `${room.adults} ${room.adults === 1 ? "adulto" : "adulti"}`;
  if (!room.children.length) return adults;
  return `${adults} · ${room.children.length === 1 ? "1 bambino" : `${room.children.length} bambini`} (${room.children.join(", ")} anni)`;
}

function detailLink(hit: StayHit, query: Query) {
  const params = new URLSearchParams({ check_in: query.check_in, check_out: query.check_out, rooms: JSON.stringify(query.rooms), destination: hit.destination.slug });
  return `/pacchetti/${encodeURIComponent(hit.packageSlug)}?${params}#prenota`;
}

function StayCard({ hit, query, nights }: { hit: StayHit; query: Query; nights: number }) {
  const photo = hit.product ? packageCover(hit.product) : null;
  const blocked = hit.status === "unavailable";
  return <article className={styles.card} data-status={hit.status}>
    <div className={styles.photo}>{photo ? <Image src={photo} alt={hit.hotel.name} fill sizes="(max-width: 750px) 92vw, 300px" /> : <span className={styles.placeholder} aria-hidden="true">{hit.hotel.name.slice(0, 1)}</span>}</div>
    <div className={styles.info}>
      <div className={styles.titleRow}><span className={styles.status} data-status={hit.status}>{stayStatusLabel[hit.status]}</span>{hit.board && <span className={styles.board}>{hit.board}</span>}</div>
      <h3>{blocked ? hit.hotel.name : <Link href={detailLink(hit, query)}>{hit.hotel.name}</Link>}</h3>
      {hit.hotel.stars != null && <span className={styles.stars} aria-label={`${hit.hotel.stars} stelle`}>{"★".repeat(Math.min(5, hit.hotel.stars))}</span>}
      <p className={styles.location}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>{hit.destination.name}</p>
      {hit.reasons.length > 0 && <ul className={styles.reasons}>{hit.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
      {hit.rooms.length > 0 && <ul className={styles.rooms}>{hit.rooms.map((room) => {
        const option = cheapestOption(room);
        const requested = query.rooms[room.index];
        // `adults` della risposta conta gli adulti secondo il listino: i ragazzi oltre l'età adulta dell'hotel finiscono lì (§2.3).
        const teens = requested ? Math.max(0, room.adults - requested.adults) : 0;
        return <li key={room.index}><div><strong>Camera {room.index + 1}</strong><span>{requested ? roomSummary(requested) : ""}</span>{teens > 0 && <small className={styles.teen}>{teens === 1 ? "Per questo hotel il ragazzo paga come adulto" : `Per questo hotel ${teens} ragazzi pagano come adulti`}</small>}</div>{option ? <div className={styles.roomOption}><span>{option.name}</span><span className={styles.optionPrice}>{option.total != null ? money(option.total, option.currency) : "—"}{option.status !== "available" && <small data-status={option.status}> · {stayStatusLabel[option.status]}</small>}</span></div> : <div className={styles.roomOption}><span className={styles.muted}>Nessuna camera adatta a questi ospiti</span></div>}</li>;
      })}</ul>}
    </div>
    <div className={styles.price}>
      {blocked ? <p className={styles.muted}>Prova altre date o una diversa sistemazione degli ospiti.</p> : <>
        {hit.total != null ? <div><small>Totale da</small><strong>{money(hit.total, hit.currency)}</strong><small>{nights} {nights === 1 ? "notte" : "notti"} · {query.rooms.length === 1 ? "1 camera" : `${query.rooms.length} camere`}</small></div> : <div><strong className={styles.onRequestPrice}>Prezzo da confermare</strong><small>Disponibilità su richiesta</small></div>}
        <Link href={detailLink(hit, query)} className={styles.cta}>{hit.status === "on_request" ? "Richiedi disponibilità" : "Scegli le camere"}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
      </>}
    </div>
  </article>;
}

export default async function StayResults({ outcome, query }: { outcome: StaySearchOutcome; query: Query }) {
  const renderLocale = await getLocale();
  return localize(<section className={styles.section} aria-labelledby="stay-results-title">
    <div className={styles.heading}><div><span className={styles.eyebrow}>Solo hotel · prezzi per le tue date</span><h2 id="stay-results-title">Hotel disponibili per le tue date</h2></div><p>Prezzi per l’intero soggiorno, dal listino dell’hotel. Il totale definitivo viene verificato nel carrello.</p></div>
    {!outcome.ok ? <div className={styles.error} role="alert"><p>{outcome.message}</p>{Object.values(outcome.errors).flat().length > 0 && <ul>{Object.values(outcome.errors).flat().map((message) => <li key={message}>{message}</li>)}</ul>}</div>
      : outcome.data.length === 0 ? <div className={styles.empty}><strong>Nessun hotel trovato per queste date.</strong><p>Prova a cambiare date, destinazione o sistemazione degli ospiti.</p></div>
      : <div className={styles.list}>{outcome.data.map((hit) => <StayCard key={hit.packageId} hit={hit} query={query} nights={outcome.nights} />)}</div>}
  </section>, renderLocale);
}
