"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useCopy } from "@/components/locale-provider";
import { deleteWish } from "@/lib/actions";
import { giftWrap, isGiftSeason } from "@/lib/gift";
import { hostLabel } from "@/lib/format";
import type { ShopData, Wish } from "@/lib/types";
import { AddOverlay } from "@/components/add-overlay";

type Filter = "all" | "mine" | "partner";

function WishCard({
  item,
  owner,
  mine,
  confirming,
  onConfirm,
  onDelete,
}: {
  item: Wish;
  owner: string;
  mine: boolean;
  confirming: boolean;
  onConfirm: () => void;
  onDelete: () => void;
}) {
  const text = useCopy();
  const photoRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const gift = isGiftSeason();
  const reveal = gift && ready && !failed;
  const initial = item.name.trim().charAt(0).toUpperCase() || "W";
  const photo = new URLSearchParams();
  if (item.imageUrl) photo.set("src", item.imageUrl);
  photo.set("page", item.url);

  useEffect(() => {
    const node = photoRef.current;
    if (!node?.complete) return;
    if (node.naturalWidth > 0) setReady(true);
    else setFailed(true);
  }, []);

  return (
    <article>
      <a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        className={`relative block aspect-[3/4] overflow-hidden bg-[#f2f2f2]${
          reveal ? " gift-card" : ""
        }`}
        aria-label={item.name}
      >
        {failed ? null : (
          // Photos are proxied from shop pages, so the source is not a fixed remote host.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={photoRef}
            src={`/api/product-image?${photo.toString()}`}
            alt={item.name}
            className={`absolute inset-0 h-full w-full object-cover ${
              gift ? "gift-photo" : ""
            }`}
            onLoad={() => setReady(true)}
            onError={() => setFailed(true)}
          />
        )}
        {gift ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={giftWrap(item.id)}
            alt=""
            className="gift-wrap pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        ) : failed ? (
          <span className="absolute inset-0 flex items-center justify-center font-display text-7xl italic">
            {initial}
          </span>
        ) : null}
      </a>
      <div className="mt-2 flex items-start justify-between gap-3">
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="text-[12px] font-light leading-4 hover:underline"
        >
          {item.name}
        </a>
        <span className="shrink-0 text-[12px] font-light text-[#757575]">
          {hostLabel(item.url)}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-3">
        <p className="micro text-[#757575]">{owner}</p>
        {mine ? (
          <button
            type="button"
            className="micro cursor-pointer hover:underline"
            onClick={confirming ? onDelete : onConfirm}
          >
            {confirming ? text.confirmDelete : text.remove}
          </button>
        ) : null}
      </div>
    </article>
  );
}

export function Shop({ data }: { data: ShopData }) {
  const text = useCopy();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onFocus = () => router.refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [router]);

  const names = new Map<string, string>([[data.me.id, data.me.displayName]]);
  if (data.partner) names.set(data.partner.id, data.partner.displayName);

  const filtered = data.items.filter((item) => {
    if (filter === "mine" && item.userId !== data.me.id) return false;
    if (filter === "partner" && item.userId === data.me.id) return false;
    if (query && !item.name.toLowerCase().includes(query.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: text.all },
    { id: "mine", label: text.mine },
    { id: "partner", label: data.partner?.displayName ?? text.partner },
  ];

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await deleteWish(id);
      if ("error" in result && result.error) {
        setError(result.error);
        return;
      }
      setConfirmId(null);
      router.refresh();
    });
  }

  return (
    <div>
      <div className="page-wrap flex flex-col gap-4 border-b border-[#e5e5e5] py-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-6 overflow-x-auto">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link shrink-0 ${
                filter === item.id
                  ? "border-b border-black"
                  : "text-[#555555]"
              }`}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-6">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={text.search}
            aria-label={text.search}
            className="w-full border-b border-black bg-transparent py-1 text-[13px] font-light outline-none placeholder:text-[#757575] md:w-44"
          />
          <button type="button" className="nav-link shrink-0" onClick={() => setAdding(true)}>
            {text.add}
          </button>
        </div>
      </div>

      <div className="page-wrap flex items-center justify-between py-4">
        <p className="micro text-[#757575]">{text.items(filtered.length)}</p>
        {error ? (
          <p className="text-[12px] font-light text-[#e90d01]" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="page-wrap flex flex-col items-center py-24 text-center">
          <h1 className="font-display text-5xl italic">
            {data.items.length === 0 ? text.empty : text.nothing}
          </h1>
          <p className="mt-4 max-w-sm text-[13px] font-light leading-6 text-[#555555]">
            {filter === "partner" && !data.partner
              ? text.noPartner
              : data.items.length === 0
                ? text.addFirst
                : text.nothingHere}
          </p>
          {filter === "partner" && !data.partner ? (
            <Link href="/account" className="btn-primary mt-8">
              {text.invite}
            </Link>
          ) : (
            <button
              type="button"
              className="btn-primary mt-8"
              onClick={() => setAdding(true)}
            >
              {text.add}
            </button>
          )}
        </div>
      ) : (
        <ul className="page-wrap grid grid-cols-2 gap-x-3 gap-y-8 pb-16 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <li key={item.id}>
              <WishCard
                item={item}
                owner={names.get(item.userId) ?? text.coupleFallback}
                mine={item.userId === data.me.id}
                confirming={confirmId === item.id}
                onConfirm={() => setConfirmId(item.id)}
                onDelete={() => remove(item.id)}
              />
            </li>
          ))}
        </ul>
      )}
      {pending ? (
        <p className="sr-only" role="status">
          {text.updating}
        </p>
      ) : null}
      {adding ? <AddOverlay onClose={() => setAdding(false)} /> : null}
    </div>
  );
}
