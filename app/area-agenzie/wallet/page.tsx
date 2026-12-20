import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAgency, getServerCoins } from "@/lib/server-api";
import { italianDate, money } from "@/lib/format";
import styles from "../area.module.css";
import wallet from "./wallet.module.css";

export const metadata: Metadata = { title: "Wallet Queen Coins | Queen Travel", robots: { index: false, follow: false } };

const coinsText = (value: number) => `${new Intl.NumberFormat("it-IT").format(value)} ${Math.abs(value) === 1 ? "coin" : "coins"}`;

export default async function WalletPage() {
  const renderLocale = await getLocale();
  const user = await getCurrentAgency();
  if (!user) redirect("/area-agenzie/accedi");
  const coins = await getServerCoins();
  return localize(<main className={styles.profilePage}>
    <section className={`${styles.profileHero} ${wallet.hero}`}>
      <div>
        <span className={styles.eyebrow}>Area riservata · Wallet</span>
        <h1>{coins?.name ?? "Queen Coins"}</h1>
        <p>Il saldo dei Queen Coins della tua agenzia: ogni coin vale {money(coins?.valuePerCoin ?? 1, coins?.currency ?? "EUR")}. Per ora si accumulano e non si possono ancora spendere.</p>
      </div>
      <span className={styles.companyBadge}>{user.agency.company_name}</span>
    </section>
    {!coins ? <section className={styles.profileForm}><p className={wallet.empty}>Non riusciamo a caricare il wallet in questo momento. Riprova tra qualche minuto.</p></section> : <>
      <section className={wallet.balanceCard} aria-label="Saldo">
        {coins.imageUrl && <Image className={wallet.coin} src={coins.imageUrl} alt="" width={132} height={132} unoptimized />}
        <div>
          <span className={wallet.label}>Saldo disponibile</span>
          <strong className={wallet.balance}>{coinsText(coins.balance)}</strong>
          <span className={wallet.value}>= {money(coins.balance * coins.valuePerCoin, coins.currency)}</span>
        </div>
        {!coins.canSpend && <p className={wallet.note}>Presto potrai usarli sulle tue pratiche. Per ora il saldo è solo consultabile.</p>}
      </section>
      <section className={styles.profileForm}>
        <div className={styles.formHeading}><span>Movimenti</span><h2>Storico dei coins.</h2></div>
        {!coins.transactions.length ? <p className={wallet.empty}>Non ci sono ancora movimenti.</p> : <ul className={wallet.list}>
          {coins.transactions.map((item) => <li key={item.id}>
            <span className={wallet.amount} data-negative={item.amount < 0}>{item.amount > 0 ? "+" : ""}{coinsText(item.amount)}</span>
            <span className={wallet.reason}>{item.reason}{item.bookingCode && <> · <Link href={`/pratica/${encodeURIComponent(item.bookingCode)}`}>pratica {item.bookingCode}</Link></>}</span>
            <time dateTime={item.createdAt}>{italianDate(item.createdAt)}</time>
          </li>)}
        </ul>}
      </section>
    </>}
  </main>, renderLocale);
}
