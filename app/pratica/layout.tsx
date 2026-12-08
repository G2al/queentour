import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const renderLocale = await getLocale(); return localize(<><Header />{children}<Footer /></>, renderLocale); }
