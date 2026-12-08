"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCopy, useLocale } from "@/components/locale-provider";
import { BrandMark } from "@/components/brand-mark";
import { localeCookie, type Locale } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";

const localeOptions: { id: Locale; label: string; name: string }[] = [
  { id: "uk", label: "UA", name: "Українська" },
  { id: "en", label: "EN", name: "English" },
  { id: "de", label: "DE", name: "Deutsch" },
];

function LocaleSwitch({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const locale = useLocale();
  const text = useCopy();
  const router = useRouter();

  return (
    <div className="flex items-center gap-3" role="group" aria-label={text.language}>
      {localeOptions.map((option) => {
        const active = locale === option.id;
        return (
          <button
            key={option.id}
            type="button"
            className={`text-[11px] font-light uppercase leading-4 ${
              tone === "light"
                ? active
                  ? "border-b border-white text-white"
                  : "text-white/60"
                : active
                  ? "border-b border-black"
                  : "text-[#757575]"
            }`}
            aria-current={active ? "true" : undefined}
            aria-label={option.name}
            onClick={() => {
              if (active) return;
              document.cookie = localeCookie(option.id);
              router.refresh();
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M1 4.5h16M1 9h16M1 13.5h16" stroke="currentColor" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" />
    </svg>
  );
}

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const text = useCopy();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  async function signOut() {
    setLeaving(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  const links = signedIn
    ? [
        { href: "/", label: text.all },
        { href: "/account", label: text.account },
      ]
    : [
        { href: "/login", label: text.signIn },
        { href: "/signup", label: text.register },
      ];

  return (
    <header className="sticky top-0 z-40 bg-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:px-3 focus:py-2"
      >
        {text.skip}
      </a>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 bg-black px-5 py-2 text-[10px] font-light uppercase text-white md:px-8 xl:px-28">
        <span />
        <span className="text-center">{text.promo}</span>
        <span className="justify-self-end">
          <LocaleSwitch tone="light" />
        </span>
      </div>
      <div className="page-wrap relative flex h-14 items-center justify-between border-b border-[#e5e5e5]">
        <div className="flex flex-1 items-center">
          <button
            type="button"
            className="nav-link md:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(true)}
          >
            <MenuIcon />
            <span className="sr-only">{text.menu}</span>
          </button>
        </div>
        <Link
          href="/"
          className="absolute left-1/2 -translate-x-1/2"
          aria-label="Wish"
        >
          <BrandMark />
        </Link>
        <nav className="hidden flex-1 items-center justify-end gap-6 md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="nav-link">
              {link.label}
            </Link>
          ))}
          {signedIn ? (
            <button
              type="button"
              className="nav-link disabled:opacity-50"
              onClick={signOut}
              disabled={leaving}
            >
              {text.signOut}
            </button>
          ) : null}
        </nav>
      </div>
      {open ? (
        <div
          id="site-menu"
          className="fixed inset-0 z-50 flex flex-col bg-white px-6 py-5"
        >
          <div className="flex items-center justify-between">
            <BrandMark />
            <button
              type="button"
              className="nav-link"
              onClick={() => setOpen(false)}
            >
              <CloseIcon />
              <span className="sr-only">{text.close}</span>
            </button>
          </div>
          <nav className="mt-16 flex flex-col gap-6">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[15px] font-light uppercase"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {signedIn ? (
              <button
                type="button"
                className="text-left text-[15px] font-light uppercase disabled:opacity-50"
                onClick={signOut}
                disabled={leaving}
              >
                {text.signOut}
              </button>
            ) : null}
            <LocaleSwitch />
          </nav>
        </div>
      ) : null}
    </header>
  );
}
