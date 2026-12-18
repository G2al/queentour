import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import OceanInteractions from "./components/OceanInteractions";
import { CartProvider } from "./components/booking/CartProvider";
import { LanguageProvider } from "./components/LanguageProvider";
import { getLocale } from "@/lib/server-locale";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Queen Travel | Specialisti Egitto e Hurghada",
  description:
    "Queen Travel, specialista Egitto: soggiorni, volo + hotel, trasferimenti ed escursioni a Hurghada e sul Mar Rosso.",
  icons: {
    icon: {
      url: "/images/queen-travel-colori.png",
      type: "image/png",
    },
    shortcut: "/images/queen-travel-colori.png",
    apple: "/images/queen-travel-colori.png",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><LanguageProvider locale={locale}><CartProvider><OceanInteractions />{children}</CartProvider></LanguageProvider></body>
    </html>
  );
}
