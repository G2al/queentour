import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import type { Metadata } from "next";
import CartPage from "@/app/components/booking/CartPage";
export const metadata: Metadata = { title: "Il tuo carrello | Queen Travel", robots: { index: false, follow: false } };
export default async function Page() {
  const renderLocale = await getLocale(); return localize(<CartPage />, renderLocale); }
