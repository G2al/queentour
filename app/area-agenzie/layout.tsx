import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import FloatingWhatsApp from "@/app/components/FloatingWhatsApp";

export default async function AgencyLayout({ children }: { children: React.ReactNode }) {
  const renderLocale = await getLocale();
  return localize(<><Header />{children}<Footer /><FloatingWhatsApp /></>, renderLocale);
}
