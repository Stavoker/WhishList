"use client";

import Link from "next/link";
import { useCopy } from "@/components/locale-provider";
import { isGiftSeason } from "@/lib/gift";

const SNOW_LAYERS = [
  { count: 36, duration: 18 },
  { count: 34, duration: 27 },
  { count: 30, duration: 39 },
];

function snowUnit(index: number, salt: number) {
  return ((Math.imul(index + 1, salt) >>> 0) % 1000) / 1000;
}

const FLAKES = SNOW_LAYERS.flatMap((layer, layerIndex) =>
  Array.from({ length: layer.count }, (_, index) => {
    const id = layerIndex * 100 + index;
    return {
      left: `${snowUnit(id, 2654435761) * 100}%`,
      size: 5 + snowUnit(id, 1597334677) * 12,
      duration: `${layer.duration}s`,
      delay: `${-(layer.duration * index) / layer.count}s`,
      x1: `${(snowUnit(id, 2246822519) - 0.5) * 90}px`,
      x2: `${(snowUnit(id, 3266489917) - 0.5) * 70}px`,
      x3: `${(snowUnit(id, 668265263) - 0.5) * 110}px`,
      spin: `${Math.round((snowUnit(id, 374761393) - 0.5) * 80)}deg`,
      opacity: 0.28 + snowUnit(id, 1442695041) * 0.62,
    };
  }),
);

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
            rotate: flake.spin,
            ["--snow-x1" as string]: flake.x1,
            ["--snow-x2" as string]: flake.x2,
            ["--snow-x3" as string]: flake.x3,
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
    {
      index: "01",
      title: text.chapterAccount,
      body: text.chapterAccountText,
      image: "/chapters/account-vivid.jpg",
    },
    {
      index: "02",
      title: text.chapterCouple,
      body: text.chapterCoupleText,
      image: "/chapters/couple-vivid.jpg",
    },
    {
      index: "03",
      title: text.chapterWish,
      body: text.chapterWishText,
      image: "/chapters/wish-vivid.jpg",
    },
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
      <section className="grid grid-cols-1 gap-x-3 gap-y-12 px-3 pb-16 pt-12 md:grid-cols-3 md:px-5 md:pt-16">
        {chapters.map((chapter) => (
          <Link key={chapter.index} href="/signup" className="group block">
            <span className="block aspect-[3/4] overflow-hidden bg-[#f2f2f2]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={chapter.image}
                alt=""
                className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </span>
            <span className="mt-4 block px-2">
              <span className="font-display text-5xl italic leading-none">{chapter.index}</span>
              <span className="mt-4 block text-[13px] font-light uppercase">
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
