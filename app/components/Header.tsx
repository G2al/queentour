import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import { getAgencySession, getServerCoins } from "@/lib/server-api";
import HeaderClient from "./HeaderClient";

export default async function Header() {
  const renderLocale = await getLocale();
  const session = await getAgencySession();
  // Saldo dei Queen Coins: da /auth/me; l'icona piccola arriva dal wallet (se non risponde, quella di /auth/me).
  const wallet = session.user ? await getServerCoins() : null;
  const coins = session.user ? { balance: wallet?.balance ?? session.user.agency.coins?.balance ?? 0, icon: wallet?.iconUrl ?? session.user.agency.coins?.image_url ?? null } : null;
  return localize(<HeaderClient agencyName={session.user?.agency.company_name ?? null} coins={coins} clearInvalidSession={session.invalid} />, renderLocale);
}
