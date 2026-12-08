import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import { getAgencySession } from "@/lib/server-api";
import HeaderClient from "./HeaderClient";

export default async function Header() {
  const renderLocale = await getLocale();
  const session = await getAgencySession();
  return localize(<HeaderClient agencyName={session.user?.agency.company_name ?? null} clearInvalidSession={session.invalid} />, renderLocale);
}
