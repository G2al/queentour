"use client";
import { localize } from "@/lib/localize";
import { useLocale as useRenderLocale } from "@/app/components/LanguageProvider";
import Image from "next/image";
import styles from "./FloatingWhatsApp.module.css";

const whatsappUrl =
  "https://wa.me/3908119348460?text=Ciao%20Queen%20Travel%2C%20vorrei%20ricevere%20maggiori%20informazioni.";

export default function FloatingWhatsApp() {
  const renderLocale = useRenderLocale();
  return localize((
    <a
      className={styles.floating}
      href={whatsappUrl}
      target="_blank"
      rel="noreferrer"
      aria-label="Scrivi a Queen Travel su WhatsApp"
    >
      <span>Scrivici su WhatsApp</span>
      <Image src="/images/whatsapp.webp" alt="" width={1024} height={1024} sizes="42px" />
    </a>
  ), renderLocale);
}
