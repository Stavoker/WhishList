"use client";

import { createContext, useContext, useState } from "react";
import { copy, localeCookie, locales, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
}>({
  locale: "uk",
  setLocale: () => undefined,
});

function pageTitle(locale: Locale, current: string) {
  for (const candidate of locales) {
    const text = copy(candidate);
    const titles = [
      text.metaTitle,
      `${text.signIn} — Wish`,
      `${text.createAccount} — Wish`,
      `${text.account} — Wish`,
    ];
    const index = titles.indexOf(current);
    if (index === -1) continue;
    const next = copy(locale);
    return [
      next.metaTitle,
      `${next.signIn} — Wish`,
      `${next.createAccount} — Wish`,
      `${next.account} — Wish`,
    ][index];
  }
  return current;
}

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const [current, setCurrent] = useState(locale);

  function setLocale(next: Locale) {
    setCurrent(next);
    document.cookie = localeCookie(next);
    document.documentElement.lang = next;
    document.title = pageTitle(next, document.title);
  }

  return (
    <LocaleContext.Provider value={{ locale: current, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext).locale;
}

export function useSetLocale() {
  return useContext(LocaleContext).setLocale;
}

export function useCopy() {
  return copy(useLocale());
}
