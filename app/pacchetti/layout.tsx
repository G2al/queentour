import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import Footer from "@/app/components/Footer";
import FloatingWhatsApp from "@/app/components/FloatingWhatsApp";
import Header from "@/app/components/Header";

export default async function PackagesLayout({ children }: { children: React.ReactNode }) {
  const renderLocale = await getLocale();
  return localize((
    <>
      <Header />
      {children}
      <Footer />
      <FloatingWhatsApp />
    </>
  ), renderLocale);
}
