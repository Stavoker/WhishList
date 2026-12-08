"use client";

import { useState } from "react";

export function SetupNotice({ sql }: { sql: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
  }

  return (
    <section className="page-wrap mx-auto flex max-w-xl flex-col py-20">
      <p className="micro text-[#757575]">Один крок</p>
      <h1 className="mt-3 font-display text-5xl italic">База</h1>
      <p className="mt-6 text-[13px] font-light leading-6 text-[#555555]">
        Таблиці вішліста ще не створені. Відкрийте SQL Editor, вставте скрипт і
        натисніть Run. Потім оновіть цю сторінку.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <a
          className="btn-primary"
          href="https://supabase.com/dashboard/project/geureqnoeqgqqpovivge/sql/new"
          target="_blank"
          rel="noreferrer"
        >
          SQL Editor
        </a>
        <button type="button" className="btn-secondary" onClick={copy}>
          {copied ? "Скопійовано" : "Копіювати скрипт"}
        </button>
      </div>
    </section>
  );
}
