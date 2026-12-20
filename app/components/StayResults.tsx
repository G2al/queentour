import Image from "next/image";
import Link from "next/link";
import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import { money } from "@/lib/format";
import type { SearchRoom } from "@/lib/search-guests";
import type { StayHit, StaySearchOutcome } from "@/lib/stay-search";
import { cheapestOption, splitOptions, stayStatusLabel } from "@/lib/stays";
import { packageCover } from "@/lib/offers";
import styles from "./StayResults.module.css";

type Query = { destination?: string; check_in: string; check_out: string; rooms: SearchRoom[] };
/** Parametri della ricerca in corso: servono a costruire i link dei filtri senza perdere date e ospiti. */
type Params = Record<string, string>;

export function roomSummary(room: SearchRoom) {
  const adults = `${room.adults} ${room.adults === 1 ? "adulto" : "adulti"}`;
  if (!room.children.length) return adults;
  return `${adults} · ${room.children.length === 1 ? "1 bambino" : `${room.children.length} bambini`} (${room.children.join(", ")} anni)`;
}

function detailLink(hit: StayHit, query: Query) {
  const params = new URLSearchParams({ check_in: query.check_in, check_out: query.check_out, rooms: JSON.stringify(query.rooms), destination: hit.destination.slug });
  return `/pacchetti/${encodeURIComponent(hit.packageSlug)}?${params}#prenota`;
}

function withParams(params: Params, change: Params) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, ...change })) if (value) next.set(key, value);
  return `/pacchetti?${next}`;
}

/** Totale del soggiorno: quello del backend, altrimenti la somma delle camere più convenienti (anche su richiesta). */
function stayTotal(hit: StayHit) {
  if (hit.total != null) return hit.total;
  const totals = hit.rooms.map((room) => cheapestOption(room)?.total ?? null);
  return totals.length && totals.every((total) => total != null) ? totals.reduce<number>((sum, total) => sum + total!, 0) : null;
}

const STAR_CHIPS = [{ value: "", label: "Tutte" }, { value: "3", label: "3★ e più" }, { value: "4", label: "4★ e più" }, { value: "5", label: "5★" }];

function StayCard({ hit, query, nights }: { hit: StayHit; query: Query; nights: number }) {
  const photo = hit.product ? packageCover(hit.product) : null;
  const blocked = hit.status === "unavailable";
  const total = blocked ? null : stayTotal(hit);
  const single = hit.rooms.length === 1;
  const picture = photo ? <Image src={photo} alt="" fill sizes="(max-width: 650px) 92vw, 240px" /> : <span className={styles.placeholder}>{hit.hotel.name.slice(0, 1)}</span>;
  return <article className={styles.card} data-status={hit.status}>
    {blocked ? <div className={styles.photo}>{picture}</div> : <Link href={detailLink(hit, query)} className={styles.photo} tabIndex={-1} aria-hidden="true">{picture}</Link>}
    <div className={styles.info}>
      <h3>{blocked ? hit.hotel.name : <Link href={detailLink(hit, query)}>{hit.hotel.name}</Link>}</h3>
      <p className={styles.meta}>
        {hit.hotel.stars != null && hit.hotel.stars > 0 && <span className={styles.stars} aria-label={`${hit.hotel.stars} stelle`}>{"★".repeat(Math.min(5, hit.hotel.stars))}</span>}
        <span className={styles.location}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>{hit.destination.name}</span>
        {hit.board && <span className={styles.board}>{hit.board}</span>}
      </p>
      {blocked && hit.reasons.length > 0 && <p className={styles.reasons}>{hit.reasons[0]}</p>}
      {!blocked && hit.rooms.length > 0 && <ul className={styles.rooms}>{hit.rooms.map((room) => {
        const option = cheapestOption(room);
        const others = Math.max(0, splitOptions(room.options).fitting.filter((item) => item.status !== "unavailable").length - 1);
        const requested = query.rooms[room.index];
        // `adults` della risposta conta gli adulti secondo il listino: i ragazzi oltre l'età adulta dell'hotel finiscono lì (§2.3).
        const teens = requested ? Math.max(0, room.adults - requested.adults) : 0;
        return <li key={room.index}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7M4 15h16M7 10V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v3" /></svg>
          <div>
            {option ? <strong>{!single && `Camera ${room.index + 1}: `}{option.name}</strong> : <strong className={styles.muted}>{!single && `Camera ${room.index + 1}: `}nessuna camera adatta</strong>}
            {requested && <span>{roomSummary(requested)}{others > 0 && <> · <em>{others === 1 ? "1 altra camera" : `altre ${others} camere`} tra cui scegliere</em></>}</span>}
            {teens > 0 && <small className={styles.teen}>{teens === 1 ? "Per questo hotel il ragazzo paga come adulto" : `Per questo hotel ${teens} ragazzi pagano come adulti`}</small>}
          </div>
          {!single && option?.total != null && <span className={styles.roomPrice}>{money(option.total, option.currency)}</span>}
        </li>;
      })}</ul>}
    </div>
    <div className={styles.price}>
      {blocked ? <p className={styles.muted}>Non disponibile per queste date. Prova altre date o una diversa sistemazione.</p> : <>
        <div className={styles.amount}>
          {total != null ? <><small>Totale · {nights} {nights === 1 ? "notte" : "notti"}</small><strong>{money(total, hit.currency)}</strong></> : <strong className={styles.toConfirm}>Prezzo su richiesta</strong>}
          <span className={styles.status} data-status={hit.status}>{hit.status === "on_request" ? "Disponibilità da confermare" : stayStatusLabel[hit.status]}</span>
        </div>
        <Link href={detailLink(hit, query)} className={styles.cta}><span>{hit.status === "on_request" ? "Richiedi disponibilità" : "Scegli la camera"}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
      </>}
    </div>
  </article>;
}

export default async function StayResults({ outcome, query, params, stars = "", search = "" }: { outcome: StaySearchOutcome; query: Query; params: Params; stars?: string; search?: string }) {
  const renderLocale = await getLocale();
  const count = outcome.ok ? outcome.data.length : 0;
  const hidden = Object.entries(params).filter(([key, value]) => value && key !== "search");
  return localize(<section className={styles.section} id="risultati" aria-labelledby="stay-results-title">
    <div className={styles.toolbar}>
      <h1 id="stay-results-title">{outcome.ok ? (count === 1 ? "1 hotel per le tue date" : `${count} hotel per le tue date`) : "Hotel per le tue date"}</h1>
      <div className={styles.filters}>
        <nav className={styles.chips} aria-label="Categoria hotel">{STAR_CHIPS.map((chip) => <Link key={chip.value} href={withParams(params, { stars: chip.value })} aria-current={stars === chip.value ? "true" : undefined} scroll={false}>{chip.label}</Link>)}</nav>
        <form className={styles.nameSearch} action="/pacchetti" method="get" role="search">
          {hidden.map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)}
          <label htmlFor="stay-name-search" className={styles.srOnly}>Cerca un hotel per nome</label>
          <input id="stay-name-search" name="search" defaultValue={search} placeholder="Nome hotel" autoComplete="off" />
          <button type="submit" aria-label="Cerca per nome"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg></button>
        </form>
      </div>
    </div>
    {(stars || search) && <p className={styles.active}>Filtri attivi: {[stars && STAR_CHIPS.find((chip) => chip.value === stars)?.label, search && `“${search}”`].filter(Boolean).join(" · ")} <Link href={withParams(params, { stars: "", search: "" })} scroll={false}>Togli i filtri</Link></p>}
    {!outcome.ok ? <div className={styles.error} role="alert"><p>{outcome.message}</p>{Object.values(outcome.errors).flat().length > 0 && <ul>{Object.values(outcome.errors).flat().map((message) => <li key={message}>{message}</li>)}</ul>}</div>
      : count === 0 ? <div className={styles.empty}><strong>Nessun hotel trovato per questa ricerca.</strong><p>{stars || search ? "Prova a togliere i filtri, oppure cambia date o ospiti." : "Prova a cambiare le date o a dividere gli ospiti in più camere."}</p>{(stars || search) && <Link href={withParams(params, { stars: "", search: "" })} className={styles.cta}><span>Mostra tutti gli hotel</span></Link>}</div>
      : <>
        <p className={styles.note}>Prezzi totali per l’intero soggiorno, dal listino dell’hotel. Il totale definitivo lo verifichi nel carrello.</p>
        <div className={styles.list}>{outcome.data.map((hit) => <StayCard key={hit.packageId} hit={hit} query={query} nights={outcome.nights} />)}</div>
      </>}
  </section>, renderLocale);
}
