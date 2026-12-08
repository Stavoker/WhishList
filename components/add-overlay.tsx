"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useCopy } from "@/components/locale-provider";
import { addWish } from "@/lib/actions";

export function AddOverlay({ onClose }: { onClose: () => void }) {
  const text = useCopy();
  const router = useRouter();
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await addWish(formData);
      if ("error" in result && result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
      onClose();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-white"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="page-wrap flex h-14 items-center justify-between border-b border-[#e5e5e5]">
        <span className="w-16" />
        <h2 id={titleId} className="text-[13px] font-light uppercase">
          {text.addWishTitle}
        </h2>
        <button type="button" className="nav-link" onClick={onClose}>
          {text.close}
        </button>
      </div>
      <form
        className="mx-auto flex w-full max-w-md flex-col px-5 py-16"
        onSubmit={(event) => {
          event.preventDefault();
          submit(new FormData(event.currentTarget));
        }}
      >
        <label className="field-label" htmlFor="wish-name">
          {text.name}
        </label>
        <input
          id="wish-name"
          name="name"
          required
          maxLength={120}
          autoFocus
          placeholder={text.namePlaceholder}
          className="field-input"
        />
        <label className="field-label mt-6" htmlFor="wish-url">
          {text.link}
        </label>
        <input
          id="wish-url"
          name="url"
          type="text"
          required
          inputMode="url"
          placeholder="https://"
          className="field-input"
        />
        {error ? (
          <p className="mt-4 text-[12px] font-light text-[#e90d01]" role="alert">
            {error}
          </p>
        ) : (
          <p className="mt-4 text-[12px] font-light text-[#757575]">
            {text.photoHint}
          </p>
        )}
        <button type="submit" className="btn-primary mt-8" disabled={pending}>
          {pending ? text.adding : text.add}
        </button>
      </form>
    </div>
  );
}
