"use client";

import Link from "next/link";
import { useCopy } from "@/components/locale-provider";
import { isGiftSeason } from "@/lib/gift";

const FLAKES = Array.from({ length: 36 }, (_, index) => ({
  left: `${(index * 29 + (index % 3) * 7) % 100}%`,
  size: 7 + (index % 5) * 2,
  duration: `${24 + (index % 10) * 1.8}s`,
  delay: `${-((index * 1.7) % 28)}s`,
  drift: `${(index % 2 === 0 ? 1 : -1) * (8 + (index % 4) * 5)}px`,
  opacity: 0.32 + (index % 5) * 0.1,
}));

function Snow() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {FLAKES.map((flake, index) => (
        <svg
          key={index}
          className="snowflake"
          viewBox="0 0 24 24"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            ["--snow-drift" as string]: flake.drift,
            ["--snow-opacity" as string]: flake.opacity,
          }}
        >
          <path
            d="M12 1.5v21M4.2 4.2l15.6 15.6M1.5 12h21M4.2 19.8l15.6-15.6M12 4.5l-2 2.2M12 4.5l2 2.2M12 19.5l-2-2.2M12 19.5l2-2.2M4.5 12l2.2-2M4.5 12l2.2 2M19.5 12l-2.2-2M19.5 12l-2.2 2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </div>
  );
}

export function Landing() {
  const text = useCopy();
  const gift = isGiftSeason();
  const chapters = [
    { index: "01", title: text.chapterAccount, body: text.chapterAccountText },
    { index: "02", title: text.chapterCouple, body: text.chapterCoupleText },
    { index: "03", title: text.chapterWish, body: text.chapterWishText },
  ];

  return (
    <>
      <section
        className={
          gift
            ? "relative overflow-hidden bg-[#c8102e] text-white"
            : "page-wrap flex flex-col items-center px-6 py-20 text-center md:py-28"
        }
      >
        {gift ? <Snow /> : null}
        <div
          className={
            gift
              ? "page-wrap relative flex flex-col items-center py-20 text-center md:py-28"
              : "contents"
          }
        >
          <p className={`micro ${gift ? "text-white/75" : "text-[#757575]"}`}>
            {text.newCollection}
          </p>
          <h1 className="mt-4 font-display text-7xl italic leading-none md:text-8xl">
            Wish
          </h1>
          <p className="mt-6 text-[15px] font-light">{text.headline}</p>
          <p
            className={`mt-3 max-w-sm text-[13px] font-light leading-6 ${
              gift ? "text-white/80" : "text-[#555555]"
            }`}
          >
            {text.lead}
          </p>
          <div className="mt-10 flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link href="/signup" className="btn-primary">
              {text.createAccount}
            </Link>
            <Link href="/login" className="btn-secondary">
              {text.signIn}
            </Link>
          </div>
        </div>
      </section>
      <section className="grid grid-cols-1 gap-3 px-3 pb-16 md:grid-cols-3 md:px-5">
        {chapters.map((chapter) => (
          <Link
            key={chapter.index}
            href="/signup"
            className="flex aspect-[4/5] flex-col justify-between bg-[#f2f2f2] p-6 md:aspect-[3/4]"
          >
            <span className="font-display text-5xl italic">{chapter.index}</span>
            <span>
              <span className="block text-[13px] font-light uppercase">
                {chapter.title}
              </span>
              <span className="mt-2 block max-w-xs text-[12px] font-light leading-5 text-[#555555]">
                {chapter.body}
              </span>
            </span>
          </Link>
        ))}
      </section>
    </>
  );
}
