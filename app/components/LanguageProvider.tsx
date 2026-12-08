"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";
const Context = createContext<Locale>("it");
export function LanguageProvider({ locale, children }: { locale: Locale; children: ReactNode }) { return <Context.Provider value={locale}>{children}</Context.Provider>; }
export function useLocale() { return useContext(Context); }
