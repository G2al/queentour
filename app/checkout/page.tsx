import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import type { Metadata } from "next";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import CartPage from "@/app/components/booking/CartPage";
export const metadata: Metadata = { title: "Completa la richiesta | Queen Travel", robots: { index: false, follow: false } };
export default async function Page() {
  const renderLocale = await getLocale(); return localize(<><Header /><CartPage startCheckout /><Footer /></>, renderLocale); }
