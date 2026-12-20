"use client";
import { friendlySearchErrors } from "@/lib/search-validation";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";

import Link from "next/link";
import { FormEvent, useState } from "react";
import type { TravelPackage } from "@/app/data/travelPackages";
import type { CartRequest, Passenger, StoredItem } from "@/lib/booking-types";
import { addDays, ageAt, italianDate, money, todayRome } from "@/lib/format";
import { defaultSearchRooms, parseSearchRooms, type SearchRoom } from "@/lib/search-guests";
import { itemPassengers, requestPassenger, saveConfiguredItem } from "@/lib/cart";
import { canSearchStays, childBandsText, defaultStayOption, GUEST_ADULT_FROM_AGE, MAX_STAY_NIGHTS, overbookedTypes, problemsOf, splitOptions, stayStatusLabel, supplementLabel, teensAsAdults, type HotelAgeRules, type StayOption, type StayRules } from "@/lib/stays";
import { useCart } from "./CartProvider";
import { useCartQuote } from "./useCartQuote";
import { useResource } from "./useResources";
import { useStaySearch } from "./useStaySearch";
import { ErrorSummary, FieldErrors } from "./BookingFields";
import { CancellationList, StayStatusNotice } from "./StayInfo";
import GuestSelector from "../GuestSelector";
import DateRangePicker from "../DateRangePicker";
import PlaneLoader from "../PlaneLoader";
import styles from "./booking.module.css";
import ui from "./StayConfigurator.module.css";

type Initial = { check_in?: string; check_out?: string; rooms?: string };
type Guest = { kind: "adult" | "minor"; age: number };

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const list = (values: (string | number)[]) => values.length < 2 ? values.join("") : `${values.slice(0, -1).join(", ")} e ${values.at(-1)}`;
/** "2 adulti · 2 bambini (11 e 5 anni)" */
export function guestsText(room: SearchRoom) {
  const ages = room.children.filter((age): age is number => age != null);
  return [plural(room.adults, "adulto", "adulti"), ages.length ? `${plural(ages.length, "bambino", "bambini")} (${list(ages)} anni)` : ""].filter(Boolean).join(" · ");
}
const nightsText = (nights: number) => plural(nights, "notte", "notti");

/** Età di un viaggiatore del carrello alla data indicata: dalla data di nascita, altrimenti l'età salvata. */
function cartAge(person: Passenger, date: string) { return person.birth_date ? ageAt(person.birth_date, date) : person.age ?? -1; }

/** Ricostruisce camere e ospiti di una voce di carrello: adulti da 18 anni, gli altri con la loro età. */
function roomsFromEntry(entry: StoredItem, passengers: Passenger[], adultFrom: number): SearchRoom[] {
  const checkIn = entry.item.check_in ?? "";
  return (entry.item.rooms ?? []).map((room) => {
    const ages = room.passengers.map((position) => cartAge(passengers[position], checkIn));
    return { adults: ages.filter((age) => age >= adultFrom).length, children: ages.filter((age) => age < adultFrom) };
  });
}

/**
 * Collega gli ospiti a viaggiatori già nel carrello con la stessa età (adulti: maggiorenni).
 * Restituisce null se anche uno solo non trova corrispondenza: in quel caso sono viaggiatori nuovi.
 */
function matchTravellers(guests: Guest[], passengers: Passenger[], checkIn: string, adultFrom: number, preferred: number[]) {
  const order = [...preferred, ...passengers.map((_, index) => index).filter((index) => !preferred.includes(index))];
  const used = new Set<number>();
  const matches: number[] = [];
  for (const guest of guests) {
    const found = order.find((index) => { if (used.has(index) || !passengers[index]) return false; const age = cartAge(passengers[index], checkIn); return guest.kind === "adult" ? age >= adultFrom : age === guest.age; });
    if (found == null) return null;
    used.add(found); matches.push(found);
  }
  return matches;
}

/** Come contano le età in questo hotel: dati del listino (§9.2-9.3), il calcolo resta del backend. */
function AgeRules({ rules, rooms }: { rules: HotelAgeRules; rooms: SearchRoom[] }) {
  const renderLocale = useRenderLocale();
  const teens = rooms.flatMap((room, index) => room.children.filter((age): age is number => age != null && age >= rules.adultFromAge && age < GUEST_ADULT_FROM_AGE).map((age) => ({ room: index + 1, age })));
  const bands = childBandsText(rules);
  return localize(<details className={ui.rules} open={teens.length > 0 || undefined}>
    <summary><span className={ui.rulesIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg></span><strong>Come contano le età in questo hotel</strong></summary>
    <div>
      <p>Dai {rules.adultFromAge} anni si paga la quota adulto{bands ? `. Tariffe bambini fino a ${rules.childMaxAge} anni: ${bands}` : ""}. Il prezzo lo calcoliamo noi in base all’età che hai indicato.</p>
      {teens.length > 0 && <p className={ui.rulesHighlight}>{teens.map(({ room, age }) => `Camera ${room}: il ragazzo di ${age} anni paga come adulto`).join(" · ")}.</p>}
      {rules.provisional && <p className={ui.rulesNote}>Regole in attesa di conferma da parte dell’hotel.</p>}
    </div>
  </details>, renderLocale);
}

function OptionCard({ option, name, checked, disabled, nights, shared, onSelect, locale }: { option: StayOption; name: string; checked: boolean; disabled: boolean; nights: number; shared: string[]; onSelect: () => void; locale: string }) {
  const scarce = option.status === "available" && option.availableRooms > 0 && option.availableRooms <= 3;
  return <label className={ui.option} data-checked={checked} data-status={option.status} data-disabled={disabled}>
    <input type="radio" name={name} value={option.roomTypeId} checked={checked} disabled={disabled} onChange={onSelect} />
    <span className={ui.radio} aria-hidden="true" />
    <span className={ui.optionBody}>
      <span className={ui.optionHead}><strong>{option.name}</strong><span className={styles.statusBadge} data-status={option.status}>{stayStatusLabel[option.status]}</span></span>
      <span className={ui.optionMeta}>{option.board}</span>
      {scarce && <span className={ui.scarce}>{option.availableRooms === 1 ? "Ultima camera libera" : `Ancora ${option.availableRooms} camere libere`}</span>}
      {option.mandatorySupplements.length > 0 && <span className={ui.optionMeta}>Include {option.mandatorySupplements.map((item) => `${supplementLabel(item, locale)} del ${italianDate(item.date)} (${money(item.total, option.currency)})`).join(", ")}</span>}
      {option.status !== "available" && option.reasons.filter((reason) => !shared.includes(reason)).map((reason) => <span className={styles.reason} key={reason}>{reason}</span>)}
    </span>
    <span className={ui.optionPrice}>{option.total != null ? <><strong>{money(option.total, option.currency)}</strong><small>totale {nightsText(nights)}</small></> : <small>—</small>}</span>
  </label>;
}

export default function StayConfigurator({ product, initial, editing, onSaved }: { product: TravelPackage; initial?: Initial; editing?: StoredItem; onSaved?: () => void }) {
  const renderLocale = useRenderLocale();
  const { cart, setCart, ready, notifyCart } = useCart();
  const rulesResource = useResource<StayRules>(`stays/rules${product.destinationSlug ? `?destination=${encodeURIComponent(product.destinationSlug)}` : ""}`);
  const stayRules = rulesResource.data;
  const adultFrom = stayRules?.guestAges.adultFromAge ?? GUEST_ADULT_FROM_AGE;
  const hotelEntry = stayRules?.hotels.find((hotel) => hotel.packageSlug === product.slug);
  const hotelRules = product.rateSheet?.rules ?? hotelEntry?.rules ?? null;
  const maxNights = stayRules?.limits.maxNights ?? MAX_STAY_NIGHTS;

  const [checkIn, setCheckIn] = useState(editing?.item.check_in ?? initial?.check_in ?? "");
  const [checkOut, setCheckOut] = useState(editing?.item.check_out ?? initial?.check_out ?? "");
  const [rooms, setRooms] = useState<SearchRoom[]>(() => {
    if (editing) { const restored = roomsFromEntry(editing, cart.passengers, GUEST_ADULT_FROM_AGE); if (restored.length) return restored; }
    try { return parseSearchRooms(initial?.rooms) ?? defaultSearchRooms(); } catch { return defaultSearchRooms(); }
  });
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [datesOpen, setDatesOpen] = useState(false);
  const [choice, setChoice] = useState<(number | null)[]>(() => editing?.item.rooms?.map((room) => room.room_type_id) ?? []);
  const [optional, setOptional] = useState<string[]>(() => editing?.item.optional_supplements ?? []);
  const [sameTravellers, setSameTravellers] = useState(true);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const touch = () => { setSaved(false); setMessage(""); };

  // Calendario: dal primo arrivo vendibile all'ultima partenza (§9.2), altrimenti validità del pacchetto.
  const today = todayRome();
  const firstCheckIn = [addDays(today, 1), hotelEntry?.checkInFrom ?? product.validFrom?.slice(0, 10) ?? ""].sort().at(-1)!;
  const lastCheckOut = hotelEntry?.checkOutTo ?? (product.validTo ? addDays(product.validTo.slice(0, 10), 1) : undefined);
  const dateError = checkIn && (checkIn < firstCheckIn || (lastCheckOut && checkIn >= lastCheckOut)) ? `Gli arrivi sono possibili dal ${italianDate(firstCheckIn)}${lastCheckOut ? ` al ${italianDate(addDays(lastCheckOut, -1))}` : ""}.`
    : checkIn && checkOut && (checkOut <= checkIn || checkOut > addDays(checkIn, maxNights)) ? `Il soggiorno può durare da 1 a ${maxNights} notti.`
      : checkOut && lastCheckOut && checkOut > lastCheckOut ? `L’ultima partenza possibile è il ${italianDate(lastCheckOut)}.` : "";
  const missingAge = rooms.some((room) => room.children.includes(null));
  const searchParams = { destination: product.destinationSlug || undefined, check_in: checkIn, check_out: checkOut, rooms };
  const searchable = canSearchStays(searchParams) && !dateError;
  const search = useStaySearch(searchable ? searchParams : null);
  const hit = search.response?.data.find((result) => result.packageId === product.id);
  const nights = search.response?.meta.nights ?? 0;

  // Camera per ogni stanza: la scelta dell'utente se ancora prenotabile, altrimenti la più conveniente.
  const roomOptions = rooms.map((_, index) => splitOptions(hit?.rooms[index]?.options ?? []));
  const selected: (StayOption | null)[] = roomOptions.map(({ fitting }, index) => fitting.find((option) => option.roomTypeId === choice[index] && option.status !== "unavailable") ?? defaultStayOption(fitting));
  const overbooked = overbookedTypes(selected);
  const optionalByDate = new Map<string, { label: string; date: string; total: number; currency: string }>();
  selected.forEach((option) => option?.optionalSupplements.forEach((item) => { const current = optionalByDate.get(item.date); optionalByDate.set(item.date, { label: supplementLabel(item, renderLocale), date: item.date, total: (current?.total ?? 0) + item.total, currency: option.currency }); }));
  const optionalSupplements = [...optionalByDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const optionalDates = optional.filter((date) => optionalByDate.has(date));

  // Ospiti → passeggeri: adulti come maggiorenni, minori con l'età reale. Le date di nascita arrivano al checkout (§9.1).
  const roomGuests: Guest[][] = rooms.map((room) => [...Array.from({ length: room.adults }, () => ({ kind: "adult" as const, age: adultFrom })), ...room.children.map((age) => ({ kind: "minor" as const, age: age ?? 0 }))]);
  const flatGuests = roomGuests.flat();
  const starts = roomGuests.map((_, index) => roomGuests.slice(0, index).reduce((sum, guests) => sum + guests.length, 0));
  const matches = cart.passengers.length && checkIn ? matchTravellers(flatGuests, cart.passengers, checkIn, adultFrom, editing ? itemPassengers(editing.item) : []) : null;
  const reuse = matches && (sameTravellers || editing) ? matches : flatGuests.map(() => null);
  const passengers: Passenger[] = flatGuests.map((guest, index) => reuse[index] != null ? cart.passengers[reuse[index]!] : { birth_date: "", age: guest.age });
  const allChosen = !!hit && selected.every((option) => option != null);
  const configuration: CartRequest | null = searchable && allChosen && ready ? {
    passengers,
    items: [{ package_id: product.id, mode: "hotel_only", check_in: checkIn, check_out: checkOut, optional_supplements: optionalDates, rooms: roomGuests.map((guests, index) => ({ room_type_id: selected[index]!.roomTypeId, passengers: guests.map((_, guestIndex) => starts[index] + guestIndex) })) }],
  } : null;
  const preview = useCartQuote(configuration ? { ...configuration, passengers: configuration.passengers.map(requestPassenger) } : null);
  const quote = preview.quote;
  const quotedItem = quote?.items[0];
  const problems = Object.values(problemsOf(quote?.availabilityProblems));
  const quoteStatus = quote ? quote.status ?? (quote.available ? "available" : "unavailable") : undefined;
  const provisional = quotedItem?.rooms.some((room) => room.rules?.provisional) || hotelRules?.provisional;

  // Cosa manca per aggiungere al carrello, in parole semplici.
  const missing: string[] = [];
  if (!checkIn || !checkOut) missing.push("Scegli le date di arrivo e partenza.");
  else if (dateError) missing.push(dateError);
  if (missingAge) missing.push("Indica l’età di ogni bambino.");
  if (searchable && search.response && !hit) missing.push("Questo hotel non è disponibile per le date indicate.");
  if (hit) roomOptions.forEach(({ fitting }, index) => { if (!selected[index]) missing.push(fitting.length ? `Camera ${index + 1}: nessuna camera libera per queste date.` : `Camera ${index + 1}: nessuna camera adatta a questi ospiti.`); });
  const busy = search.loading || (!!configuration && preview.loading);

  const save = (event: FormEvent) => {
    event.preventDefault(); setMessage("");
    if (!configuration || !quote || preview.loading || preview.error) { setMessage(missing[0] ?? "Attendi il calcolo del prezzo prima di aggiungere il soggiorno."); return; }
    try {
      setCart(saveConfiguredItem(cart, product, configuration, reuse, editing?.key ?? crypto.randomUUID()));
      setSaved(true); notifyCart(product.hotel?.name || product.title, !!editing); onSaved?.();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Impossibile salvare il soggiorno."); }
  };
  const pick = (roomIndex: number, roomTypeId: number) => { touch(); setChoice((current) => { const next = [...current]; next[roomIndex] = roomTypeId; return next; }); };
  const occupancyText = (option: StayOption) => product.rateSheet?.roomTypes.find((room) => room.roomTypeId === option.roomTypeId)?.occupancyText;

  if (!ready) return localize(<div className={styles.loading}>Caricamento…</div>, renderLocale);
  return localize(<form className={`${ui.layout} ${editing ? ui.single : ""}`} onSubmit={save} noValidate>
    <div className={ui.main}>
      <section className={ui.card} aria-labelledby="stay-step-1">
        <header className={ui.stepHead}><span className={ui.stepNumber}>1</span><div><h2 id="stay-step-1">Date e ospiti</h2><p>Solo hotel, volo escluso. Prezzi dal listino dell’hotel per le tue date.</p></div></header>
        <div className={ui.dates}>
          <div className={ui.range}><DateRangePicker checkIn={checkIn} checkOut={checkOut} min={firstCheckIn} maxNights={maxNights} open={datesOpen} onOpenChange={setDatesOpen} onChange={(nextIn, nextOut) => { touch(); setCheckIn(nextIn); setCheckOut(nextOut); }} /></div>
          <div className={ui.guests}><GuestSelector rooms={rooms} onChange={(next) => { touch(); setRooms(next); }} open={guestsOpen} onOpenChange={setGuestsOpen} error={missingAge} note={hotelRules ? `In questo hotel si paga come adulto dai ${hotelRules.adultFromAge} anni.` : undefined} /></div>
        </div>
        {dateError && <p className={styles.errorText} role="alert">{dateError}</p>}
        {missingAge && <p className={styles.errorText}>Indica l’età di ogni bambino per vedere i prezzi.</p>}
        {hotelRules && <AgeRules rules={hotelRules} rooms={rooms} />}
        
      </section>

      <section className={ui.card} aria-labelledby="stay-step-2" aria-busy={search.loading}>
        <header className={ui.stepHead}><span className={ui.stepNumber}>2</span><div><h2 id="stay-step-2">Scegli {rooms.length === 1 ? "la camera" : "le camere"}</h2><p>{nights ? `Prezzi totali per ${nightsText(nights)}, tutti gli ospiti inclusi.` : "Prezzi totali del soggiorno, tutti gli ospiti inclusi."}</p></div></header>
        {!checkIn || !checkOut || dateError ? <p className={ui.placeholder}>Scegli le date per vedere le camere libere e i prezzi.</p>
          : missingAge ? <p className={ui.placeholder}>Indica l’età di ogni bambino per vedere le camere adatte.</p>
          : search.retryIn != null ? <div className={styles.notice} role="status">Molte ricerche ravvicinate: riproviamo automaticamente tra {search.retryIn} secondi.</div>
          : search.loading ? <PlaneLoader compact title="Cerchiamo le camere libere" detail="Controlliamo disponibilità e prezzi per le tue date." />
          : search.error ? <div className={styles.error} role="alert">{search.error.status === 422 ? friendlySearchErrors(search.error.errors).join(" ") || "Controlla date e ospiti e riprova." : search.error.message}{search.error.status !== 422 && <> <button type="button" className={styles.secondary} onClick={search.retry}>Riprova</button></>}<ErrorSummary errors={search.error.errors ?? {}} /></div>
          : !hit ? <p className={styles.notice}>Questo hotel non risulta disponibile per le date e gli ospiti indicati. Prova a cambiare le date.</p>
          : <div className={ui.rooms}>
            {hit.status === "unavailable" && hit.reasons.length > 0 && <StayStatusNotice status="unavailable" reasons={hit.reasons} />}
            {rooms.map((room, roomIndex) => {
              const { fitting, excluded } = roomOptions[roomIndex];
              const teens = teensAsAdults(room.children, hotelRules);
              // Motivi uguali per tutte le camere (es. release superato): si scrivono una volta sola, sopra l'elenco.
              const pending = fitting.filter((option) => option.status !== "available");
              const shared = pending.length > 1 ? pending[0].reasons.filter((reason) => pending.every((option) => option.reasons.includes(reason))) : [];
              return <fieldset className={ui.roomGroup} key={roomIndex}>
                <legend className={ui.roomLegend}>{rooms.length > 1 && <span>Camera {roomIndex + 1}</span>}{guestsText(room)}</legend>
                {teens > 0 && <p className={ui.roomNote}>Per l’hotel {teens === 1 ? "il ragazzo conta" : `${teens} ragazzi contano`} come {teens === 1 ? "adulto" : "adulti"}: le camere qui sotto tengono già conto di questo.</p>}
                {shared.length > 0 && <p className={ui.sharedNote}>{pending.length === fitting.length ? "Per queste date tutte le camere sono su richiesta: " : "Alcune camere sono su richiesta: "}{shared.join(" ")}</p>}
                {fitting.length > 0 ? <div className={ui.options} role="radiogroup" aria-label={`Camera ${roomIndex + 1}`}>
                  {fitting.map((option) => <OptionCard key={option.roomTypeId} option={option} name={`room-${roomIndex}`} checked={selected[roomIndex]?.roomTypeId === option.roomTypeId} disabled={option.status === "unavailable"} nights={nights} shared={shared} locale={renderLocale} onSelect={() => pick(roomIndex, option.roomTypeId)} />)}
                </div> : <p className={styles.notice}>Nessuna camera di questo hotel può ospitare {guestsText(room)}. Prova a dividere gli ospiti in più camere.</p>}
                {excluded.length > 0 && <details className={ui.excluded}><summary>{plural(excluded.length, "camera non adatta", "camere non adatte")} a questi ospiti</summary><ul>{excluded.map((option) => <li key={option.roomTypeId}><strong>{option.name}</strong><span>{option.reasons[0] ?? (occupancyText(option) ? `Ospita ${occupancyText(option)}.` : "")}</span></li>)}</ul></details>}
                <FieldErrors errors={preview.error?.errors} path={`items.0.rooms.${roomIndex}`} /><FieldErrors errors={preview.error?.errors} path={`items.0.rooms.${roomIndex}.room_type_id`} />
              </fieldset>;
            })}
            {overbooked.map((item) => <p className={styles.onRequest} key={item.name}><strong>{item.name}:</strong> hai scelto {item.requested} camere ma ne {item.free === 1 ? "resta libera" : "restano libere"} {item.free}. Scegli un’altra tipologia per {item.requested - item.free === 1 ? "una delle camere" : "le altre camere"}.</p>)}
          </div>}
      </section>

      {optionalSupplements.length > 0 && <section className={ui.card} aria-labelledby="stay-step-3">
        <header className={ui.stepHead}><span className={ui.stepNumber}>3</span><div><h2 id="stay-step-3">Extra facoltativi</h2><p>Valgono per tutti gli ospiti di tutte le camere.</p></div></header>
        <div className={ui.extras}>{optionalSupplements.map((item) => <label className={ui.extra} data-checked={optionalDates.includes(item.date)} key={item.date}><input type="checkbox" checked={optionalDates.includes(item.date)} onChange={(event) => { touch(); setOptional((current) => event.target.checked ? [...current, item.date] : current.filter((date) => date !== item.date)); }} /><span><strong>{item.label}</strong><small>{italianDate(item.date)}</small></span><span className={ui.extraPrice}>+ {money(item.total, item.currency)}</span></label>)}</div>
      </section>}
    </div>

    <aside className={ui.summary} aria-labelledby="stay-summary">
      <div className={ui.summaryCard}>
        <span className={styles.eyebrow}>Il tuo soggiorno</span>
        <h2 id="stay-summary">{product.hotel?.name || product.title}</h2>
        <dl className={ui.facts}>
          <div><dt>Date</dt><dd>{checkIn && checkOut && !dateError ? `${italianDate(checkIn)} → ${italianDate(checkOut)}${nights ? ` · ${nightsText(nights)}` : ""}` : "Da scegliere"}</dd></div>
          <div><dt>Ospiti</dt><dd>{rooms.map((room, index) => <span key={index}>{rooms.length > 1 ? `Camera ${index + 1}: ` : ""}{missingAge ? `${plural(room.adults, "adulto", "adulti")}${room.children.length ? ` · ${plural(room.children.length, "bambino", "bambini")}` : ""}` : guestsText(room)}</span>)}</dd></div>
        </dl>
        <div className={ui.quote} data-updating={preview.loading} aria-live="polite">
          {quote && quotedItem ? <>
            {quotedItem.rooms.map((room) => <div className={ui.quoteRoom} key={room.index}>
              <div className={ui.quoteLine}><span>{rooms.length > 1 ? `Camera ${room.index + 1} · ` : ""}{room.roomType}</span><strong>{money(room.total, quote.currency)}</strong></div>
              <details className={ui.breakdown}><summary>Dettaglio del prezzo</summary><ul className={styles.lines}>{room.lines.map((line, index) => <li key={index}><span>{line.label}</span><strong>{money(line.amount, quote.currency)}</strong></li>)}</ul></details>
              <CancellationList bands={room.cancellation} currency={quote.currency} />
            </div>)}
            <div className={ui.totalRow}><span>Totale</span><strong>{money(quote.totals.total, quote.currency)}</strong></div>
            <StayStatusNotice status={quoteStatus} reasons={problems} />
            {provisional && quoteStatus === "available" && <p className={ui.small}>Le regole per i bambini sono in attesa di conferma dall’hotel: il prezzo è quello calcolato oggi.</p>}
          </> : busy ? <p className={ui.small} role="status">{search.loading ? "Cerchiamo le camere…" : "Calcoliamo il prezzo…"}</p>
            : <p className={ui.small}>Il totale compare appena scegli date e camere.</p>}
          {preview.error && <div className={styles.error} role="alert">{preview.error.message}{preview.error.status !== 422 && preview.error.status !== 429 && <> <button type="button" className={styles.secondary} onClick={preview.retry}>Ricalcola</button></>}<ErrorSummary errors={preview.error.errors ?? {}} /></div>}
        </div>
        {message && <div className={styles.error} role="alert">{message}</div>}
        {saved ? <div className={ui.added} role="status">
          <strong>{editing ? "Soggiorno aggiornato" : "Soggiorno aggiunto al carrello"}</strong>
          <p>Nel carrello inserisci i dati dei viaggiatori e scegli come proseguire.</p>
          {!editing && <div className={ui.addedActions}><Link href="/carrello" className={styles.primary}>Vai al carrello</Link><Link href="/pacchetti" className={styles.secondary}>Aggiungi un’esperienza</Link></div>}
        </div> : <>
          <button className={`${styles.primary} ${styles.wide} ${ui.cta}`} type="submit" disabled={!configuration || !quote || preview.loading || !!preview.error}>{preview.loading && configuration ? "Calcolo del prezzo…" : quoteStatus === "on_request" ? (editing ? "Salva: disponibilità da confermare" : "Aggiungi e richiedi disponibilità") : editing ? "Salva le modifiche" : "Aggiungi al carrello"}</button>
          {missing.length > 0 && !busy && <ul className={ui.missing}>{missing.map((item) => <li key={item}>{item}</li>)}</ul>}
          {matches && !editing && cart.passengers.length > 0 && <label className={styles.check}><input type="checkbox" checked={sameTravellers} onChange={(event) => setSameTravellers(event.target.checked)} /><span>Sono gli stessi viaggiatori già nel carrello</span></label>}
        </>}
        {!editing && !saved && <ol className={ui.how}>
          <li><strong>Scegli le camere</strong>: il prezzo è calcolato sul listino dell’hotel per le tue date.</li>
          <li><strong>Aggiungi al carrello</strong>: non paghi nulla e non blocchi ancora le camere.</li>
          <li><strong>Nel carrello</strong> inserisci i dati dei viaggiatori e chiedi un preventivo, un’opzione o la conferma.</li>
        </ol>}
      </div>
    </aside>
  </form>, renderLocale);
}
