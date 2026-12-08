import { localize } from "@/lib/localize";
import { getLocale } from "@/lib/server-locale";
import type { ReactNode } from "react";

export default async function Template({ children }: { children: ReactNode }) {
  const renderLocale = await getLocale();
  return localize(<>{children}</>, renderLocale);
}
