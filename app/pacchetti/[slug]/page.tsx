import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { PackagePeriod, TravelPackage } from "@/app/data/travelPackages";
import { ApiError } from "@/lib/api";
import { getServerPackage } from "@/lib/server-api";
import ItinerarySteps from "./ItinerarySteps";
import styles from "./page.module.css";
import OfferFeatures from "@/app/components/booking/OfferFeatures";
import { isStayOffer, offerDuration, packageCover } from "@/lib/offers";
import PackagePrice from "@/app/components/booking/PackagePrice";
import BookingConfigurator from "@/app/components/booking/BookingConfigurator";
import StayConfigurator from "@/app/components/booking/StayConfigurator";
import { money, italianDate, todayRome } from "@/lib/format";
import { nightsBetween, shortDate } from "@/lib/calendar";
import { checkSearchDates } from "@/lib/search-validation";

const formatPrice = money;
const formatDate = italianDate;

async function loadPackage(slug: string) {
  try { return await getServerPackage(slug); }
  catch (error) { if (error instanceof ApiError && error.status === 404) notFound(); throw error; }
}

export async function generateMetadata({ params }: PageProps<"/pacchetti/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  try {
    const item = await loadPackage(slug);
    return { title: `${item.title} | Queen Travel`, description: item.description || undefined };
  } catch { return {}; }
}

async function PeriodPrice({ label, amount, currency, fallback }: { label: string; amount: number | null; currency: string; fallback: string }) {
  const renderLocale = await getLocale();
  return localize(<div className={styles.tariff}><span>{label}</span><strong>{amount == null ? fallback : formatPrice(amount, currency)}</strong></div>, renderLocale);
}

async function PriceList({ periods, travelPackage }: { periods: PackagePeriod[]; travelPackage: TravelPackage }) {
  const renderLocale = await getLocale();
  return localize(<section className={styles.block}><span className={styles.sectionEyebrow}>Listino al pubblico</span><h2>Periodi e quote disponibili</h2><p className={styles.priceListIntro}>{isStayOffer(travelPackage) ? "Quote a persona a notte. Il totale del soggiorno, con eventuali supplementi e volo, viene verificato nel configuratore." : travelPackage.priceUnit === "per_service" ? "Quota unica a servizio per il gruppo." : "Quote a persona per il servizio."}</p><div className={styles.periods}>{periods.map((period) => <article className={styles.periodCard} key={period.id}><header><div><span>{period.name}</span><strong>{formatDate(period.startDate)} — {formatDate(period.endDate)}</strong></div></header><div className={styles.tariffs}><PeriodPrice label={travelPackage.priceUnit === "per_service" ? "Servizio" : "Adulto"} amount={period.adultPrice} currency={travelPackage.currency} fallback="Su richiesta" />{travelPackage.priceUnit === "per_person" && <><PeriodPrice label="3°/4° letto adulto" amount={period.extraBedAdultPrice} currency={travelPackage.currency} fallback="Quota base" /><PeriodPrice label="Bambino" amount={period.childPrice} currency={travelPackage.currency} fallback="Quota base" /><PeriodPrice label="Infant" amount={period.infantPrice} currency={travelPackage.currency} fallback="Gratuito" /><PeriodPrice label="Supplemento singola" amount={period.singleSupplement} currency={travelPackage.currency} fallback="Non previsto" /></>}</div></article>)}</div></section>, renderLocale);
}

export default async function PackageDetailPage({ params, searchParams }: PageProps<"/pacchetti/[slug]">) {
  const renderLocale = await getLocale();
  const query = await searchParams;
  const read = (key: string) => typeof query[key] === "string" ? query[key] as string : "";
  const { slug } = await params;
  const travelPackage = await loadPackage(slug);
  const descriptionParagraphs = (travelPackage.longDescription || travelPackage.description || "").split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const cover = packageCover(travelPackage);
  const hotel = travelPackage.hotel;
  const hotelDetails = !!hotel && (!!hotel.address || !!hotel.description || hotel.amenities.length > 0 || hotel.stars != null);

  const rateSheet = travelPackage.pricing === "rate_sheet";
  const policy = (travelPackage.cancellationPolicy || travelPackage.notes) && <section className={styles.block}><span className={styles.sectionEyebrow}>Informazioni utili</span><h2>Prima di partire</h2><div className={styles.policy}>{travelPackage.cancellationPolicy && <div><h3>{rateSheet ? "Politica di cancellazione dell’hotel" : "Politica di cancellazione"}</h3>{rateSheet && <p>Testo originale del listino. Le penali calcolate per le tue date compaiono nel riepilogo.</p>}{travelPackage.cancellationPolicy.split("\n").filter((line) => line.trim()).map((line, index) => <p key={index}>{line}</p>)}</div>}{travelPackage.notes && <div><h3>Note</h3><p>{travelPackage.notes}</p></div>}</div></section>;
  const hotelBlock = hotel && hotelDetails && <section className={styles.block}><span className={styles.sectionEyebrow}>Il tuo hotel</span><h2>{hotel.name}</h2>{hotel.stars != null && hotel.stars > 0 && <p className={styles.hotelStars} aria-label={`${hotel.stars} stelle`}>{"★".repeat(Math.min(5, hotel.stars))}</p>}{hotel.address && <p className={styles.priceListIntro}>{hotel.address}</p>}{hotel.description && <p className={styles.priceListIntro}>{hotel.description}</p>}{hotel.amenities.length > 0 && <div className={styles.highlights}>{hotel.amenities.map((amenity) => <div key={amenity}><strong>{amenity}</strong></div>)}</div>}</section>;
  const gallery = travelPackage.gallery && travelPackage.gallery.length > 0 && <section className={styles.block}><span className={styles.sectionEyebrow}>La proposta in immagini</span><div className={styles.gallery}>{travelPackage.gallery.map((src, index) => <a href={src} key={`${src}-${index}`} target="_blank" rel="noreferrer"><Image src={src} alt={`${travelPackage.title} · foto ${index + 1}`} width={500} height={340} sizes="(max-width: 700px) 50vw, 300px" /></a>)}</div></section>;

  // Date già scelte nella ricerca: in alto si mostrano quelle, non il prezzo "da … a notte".
  const stayDates = rateSheet && read("check_in") && read("check_out") && checkSearchDates(read("check_in"), read("check_out"), todayRome()).ok ? { checkIn: read("check_in"), checkOut: read("check_out") } : null;
  const stayNights = stayDates ? nightsBetween(stayDates.checkIn, stayDates.checkOut) : 0;
  const ratePolicy = rateSheet && (travelPackage.cancellationPolicy || travelPackage.notes) && <section className={styles.block}><span className={styles.sectionEyebrow}>Informazioni utili</span><h2>Prima di partire</h2>{travelPackage.cancellationPolicy && <details className={styles.policyDetails}><summary>Politica di cancellazione dell’hotel</summary><p className={styles.policyIntro}>Testo originale del listino. Le penali calcolate per le tue date compaiono nel riepilogo, alla voce «Penali di cancellazione».</p>{travelPackage.cancellationPolicy.split("\n").filter((line) => line.trim()).map((line, index) => <p key={index}>{line}</p>)}</details>}{travelPackage.notes && <details className={styles.policyDetails}><summary>Note</summary><p>{travelPackage.notes}</p></details>}</section>;

  if (rateSheet) return localize(<main className={styles.pageEnter}>
    <section className={`${styles.hero} ${styles.heroCompact}`}>
      <div className={styles.imageWrap}>{cover ? <Image src={cover} alt={hotel?.name || travelPackage.title} fill priority sizes="(max-width: 760px) 92vw, 50vw" /> : <span className={styles.imagePlaceholder} aria-hidden="true">{(hotel?.name || travelPackage.title).slice(0, 1)}</span>}{travelPackage.badge && <span className={styles.imageBadge}>{travelPackage.badge}</span>}</div>
      <div className={styles.heroContent}>
        <nav className={styles.breadcrumb} aria-label="Percorso"><Link href="/">Home</Link><span>/</span><Link href="/pacchetti">Egitto</Link><span>/</span><span>{travelPackage.destination}</span></nav>
        <span className={styles.eyebrow}>Solo hotel · {travelPackage.destination}</span>
        <h1>{hotel?.name || travelPackage.title}</h1>
        {hotel?.stars != null && hotel.stars > 0 && <p className={styles.hotelStars} aria-label={`${hotel.stars} stelle`}>{"★".repeat(Math.min(5, hotel.stars))}</p>}
        <p className={styles.location}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></svg>{hotel?.address || travelPackage.location}</p>
        {descriptionParagraphs.length > 0 && <div className={styles.description}>{descriptionParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
        <div className={styles.quickFacts}>
          {travelPackage.board && <div><span>Trattamento</span><strong>{travelPackage.board}</strong></div>}
          <div><span>Soggiorno</span><strong>{stayDates ? `${shortDate(stayDates.checkIn, renderLocale)} → ${shortDate(stayDates.checkOut, renderLocale)} · ${stayNights} ${stayNights === 1 ? "notte" : "notti"}` : "Scegli tu le date"}</strong></div>
        </div>
        {!stayDates && <div className={styles.packagePrice}><PackagePrice product={travelPackage} /></div>}
        <a href="#prenota" className={styles.heroCta}>{stayDates ? "Scegli la camera" : "Scegli date e camere"}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg></a>
      </div>
    </section>
    <section className={styles.stayBooking} id="prenota" aria-label="Prenota il soggiorno"><StayConfigurator product={travelPackage} initial={{ check_in: read("check_in"), check_out: read("check_out"), rooms: read("rooms") }} /></section>
    {(gallery || hotelBlock || ratePolicy) && <div className={styles.stayInfo}>{gallery}{hotelBlock}{ratePolicy}</div>}
  </main>, renderLocale);

  return localize(<main className={styles.pageEnter}>
    <section className={styles.hero}>
      <div className={styles.imageWrap}>{cover ? <Image src={cover} alt={travelPackage.title} fill priority sizes="(max-width: 760px) 92vw, 55vw" /> : <span className={styles.imagePlaceholder} aria-hidden="true">{(travelPackage.hotel?.name || travelPackage.title).slice(0, 1)}</span>}{travelPackage.badge && <span className={styles.imageBadge}>{travelPackage.badge}</span>}</div>
      <div className={styles.heroContent}>
        <nav className={styles.breadcrumb} aria-label="Percorso"><Link href="/">Home</Link><span>/</span><Link href="/pacchetti">Egitto</Link><span>/</span><span>{travelPackage.destination}</span></nav>
        <span className={styles.eyebrow}>{travelPackage.type} · {travelPackage.country}</span>
        <h1>{travelPackage.title}</h1>
        <OfferFeatures product={travelPackage} />
        <p className={styles.location}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></svg>{travelPackage.location}</p>
        {descriptionParagraphs.length > 0 && <div className={styles.description}>{descriptionParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>}
        <div className={styles.quickFacts}>
          <div><span>Durata</span><strong>{offerDuration(travelPackage)}</strong></div>
          {travelPackage.period && <div><span>Periodo</span><strong>{travelPackage.period}</strong></div>}
          {travelPackage.departures.length > 0 && <div><span>Punto di incontro</span><strong>{travelPackage.departures.join(", ")}</strong></div>}
          {travelPackage.stay && <div><span>Sistemazione</span><strong>{travelPackage.stay}</strong></div>}
        </div>
        <div className={styles.packagePrice}><PackagePrice product={travelPackage} /></div>
      </div>
    </section>

    <div className={styles.pageGrid}>
      <div className={styles.mainContent}>
        {gallery}
        {hotelBlock}
        {travelPackage.highlights.length > 0 && <section className={styles.block}><span className={styles.sectionEyebrow}>I punti forti</span><h2>Il meglio dell’esperienza</h2><div className={styles.highlights}>{travelPackage.highlights.map((highlight, index) => <div key={highlight}><span>{String(index + 1).padStart(2, "0")}</span><strong>{highlight}</strong></div>)}</div></section>}
        {travelPackage.itinerary.length > 0 && <section className={styles.block}><span className={styles.sectionEyebrow}>Programma indicativo</span><h2>L’esperienza, passo dopo passo</h2><ItinerarySteps items={travelPackage.itinerary} /></section>}
        {travelPackage.periods && travelPackage.periods.length > 0 && <PriceList periods={travelPackage.periods} travelPackage={travelPackage} />}
        {(travelPackage.included.length > 0 || travelPackage.excluded.length > 0) && <section className={`${styles.block} ${styles.servicesBlock}`}>
          {travelPackage.included.length > 0 && <div><span className={styles.sectionEyebrow}>Incluso</span><h2>Compreso nella proposta</h2><ul className={styles.included}>{travelPackage.included.map((item) => <li key={item}><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg></span>{item}</li>)}</ul></div>}
          {travelPackage.excluded.length > 0 && <div><span className={styles.sectionEyebrow}>Non incluso</span><h2>Da considerare a parte</h2><ul className={styles.excluded}>{travelPackage.excluded.map((item) => <li key={item}><span>–</span>{item}</li>)}</ul></div>}
        </section>}
        {policy}
      </div>

      <aside className={styles.sidebar} id="prenota"><BookingConfigurator product={travelPackage} initial={{ check_in: read("check_in"), check_out: read("check_out"), room_type: read("room_type"), rooms: read("rooms") }} /></aside>
    </div>
    <section className={styles.morePackages}><div><span>Continua a esplorare</span><h2>Altre esperienze in Egitto</h2></div><Link href="/pacchetti">Torna a tutte le proposte <span>→</span></Link></section>
  </main>, renderLocale);
}
