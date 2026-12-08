"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import {
  createCouple,
  deleteAccount,
  joinCouple,
  leaveCouple,
  updateDisplayName,
} from "@/lib/actions";
import type { ShopData } from "@/lib/types";

export function AccountPanel({ data }: { data: ShopData }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteAccount,
    null,
  );

  function run(
    action: () => Promise<{ error?: string; ok?: boolean } | void>,
    success?: string,
  ) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await action();
      if (result && "error" in result && result.error) {
        setError(result.error);
        return;
      }
      if (success) setNotice(success);
      setConfirmLeave(false);
      router.refresh();
    });
  }

  async function copyCode() {
    if (!data.inviteCode) return;
    await navigator.clipboard.writeText(data.inviteCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="page-wrap mx-auto flex w-full max-w-md flex-col py-16">
      <h1 className="font-display text-5xl italic">Акаунт</h1>
      <p className="mt-4 text-[13px] font-light text-[#555555]">{data.email}</p>

      <form
        key={data.me.displayName}
        className="mt-12"
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          run(() => updateDisplayName(formData), "Ім’я збережено");
        }}
      >
        <label className="field-label" htmlFor="display-name">
          Ім’я
        </label>
        <input
          id="display-name"
          name="name"
          defaultValue={data.me.displayName}
          maxLength={40}
          required
          className="field-input"
        />
        <button type="submit" className="btn-secondary mt-4" disabled={pending}>
          Зберегти
        </button>
      </form>

      <section className="mt-14 border-t border-[#e5e5e5] pt-10">
        <h2 className="text-[13px] font-light uppercase">Пара</h2>
        {data.partner ? (
          <p className="mt-4 text-[15px] font-light">
            Разом з {data.partner.displayName}
          </p>
        ) : (
          <p className="mt-4 text-[13px] font-light leading-6 text-[#555555]">
            Створіть код і надішліть його партнеру — або введіть код, який отримали.
          </p>
        )}

        {data.inviteCode ? (
          <div className="mt-8">
            <p className="micro text-[#757575]">Код запрошення</p>
            <p className="mt-3 text-[28px] font-light tracking-[0.28em]">
              {data.inviteCode}
            </p>
            <button type="button" className="micro mt-4 cursor-pointer underline" onClick={copyCode}>
              {copied ? "Скопійовано" : "Копіювати"}
            </button>
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-8">
            <button
              type="button"
              className="btn-primary"
              disabled={pending}
              onClick={() => run(createCouple)}
            >
              Створити код
            </button>
            <form
              className="flex flex-col"
              onSubmit={(event) => {
                event.preventDefault();
                const formData = new FormData(event.currentTarget);
                run(() => joinCouple(formData));
              }}
            >
              <label className="field-label" htmlFor="invite-code">
                Код партнера
              </label>
              <input
                id="invite-code"
                name="code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                maxLength={8}
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="8 символів"
                className="field-input tracking-[0.2em]"
              />
              <button type="submit" className="btn-secondary mt-4" disabled={pending}>
                Приєднатися
              </button>
            </form>
          </div>
        )}

        {data.inviteCode ? (
          <div className="mt-8">
            {confirmLeave ? (
              <div className="flex flex-col gap-3">
                <p className="text-[13px] font-light leading-6">
                  Ви вийдете з пари. Бажання залишаться у вашому списку.
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={pending}
                  onClick={() => run(leaveCouple)}
                >
                  Покинути
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmLeave(false)}
                >
                  Скасувати
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="micro cursor-pointer underline"
                onClick={() => setConfirmLeave(true)}
              >
                Покинути пару
              </button>
            )}
          </div>
        ) : null}
      </section>

      {error ? (
        <p className="mt-8 text-[12px] font-light text-[#e90d01]" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="mt-8 text-[12px] font-light" role="status">
          {notice}
        </p>
      ) : null}

      <section className="mt-14 border-t border-[#e5e5e5] pt-10">
        <h2 className="text-[13px] font-light uppercase">Видалити акаунт</h2>
        <p className="mt-4 text-[13px] font-light leading-6 text-[#555555]">
          Зникнуть профіль, код пари і всі ваші бажання.
        </p>
        {confirmDelete ? (
          <form action={deleteAction} className="mt-6 flex flex-col gap-3">
            <p className="text-[13px] font-light leading-6">
              Цю дію не можна скасувати.
            </p>
            {deleteState?.error ? (
              <p className="text-[12px] font-light text-[#e90d01]" role="alert">
                {deleteState.error}
              </p>
            ) : null}
            <button type="submit" className="btn-primary" disabled={deletePending}>
              {deletePending ? "Видаляємо" : "Видалити назавжди"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setConfirmDelete(false)}
            >
              Скасувати
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="btn-secondary mt-6"
            onClick={() => setConfirmDelete(true)}
          >
            Видалити акаунт
          </button>
        )}
      </section>
    </div>
  );
}
