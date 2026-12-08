const WRAPS = [
  "/wraps/red-white.jpg",
  "/wraps/green-red.jpg",
  "/wraps/red-red.jpg",
  "/wraps/green-white.jpg",
  "/wraps/cream-red.jpg",
  "/wraps/white-red.jpg",
  "/wraps/red-cream.jpg",
  "/wraps/cream-white.jpg",
  "/wraps/emerald-gold.jpg",
] as const;

export function isGiftSeason(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Kyiv",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  if (month === 12 && day >= 1) return true;
  return month === 1 && day <= 4;
}

export function giftWrap(id: string) {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (Math.imul(hash, 31) + id.charCodeAt(index)) >>> 0;
  }
  return WRAPS[hash % WRAPS.length];
}
