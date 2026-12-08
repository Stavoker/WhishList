"use client";

import { createContext, useContext } from "react";
import { copy, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("uk");

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function useCopy() {
  return copy(useLocale());
}
