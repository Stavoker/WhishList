"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { useCopy } from "@/components/locale-provider";
import {
  createCouple,
  deleteAccount,
  joinCouple,
  leaveCouple,
  updateDisplayName,
} from "@/lib/actions";
import type { ShopData } from "@/lib/types";

export function AccountPanel({ data }: { data: ShopData }) {
  const text = useCopy();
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
      <h1 className="font-display text-5xl italic">{text.account}</h1>
      <p className="mt-4 text-[13px] font-light text-[#555555]">{data.email}</p>

      <form
        key={data.me.displayName}
        className="mt-12"
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          run(() => updateDisplayName(formData), text.savedName);
        }}
      >
        <label className="field-label" htmlFor="display-name">
          {text.displayName}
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
          {text.save}
        </button>
      </form>

      <section className="mt-14 border-t border-[#e5e5e5] pt-10">
        <h2 className="text-[13px] font-light uppercase">{text.couple}</h2>
        {data.partner ? (
          <p className="mt-4 text-[15px] font-light">
            {text.togetherWith(data.partner.displayName)}
          </p>
        ) : (
          <p className="mt-4 text-[13px] font-light leading-6 text-[#555555]">
            {text.coupleHint}
          </p>
        )}

        {data.inviteCode ? (
          <div className="mt-8">
            <p className="micro text-[#757575]">{text.inviteCode}</p>
            <p className="mt-3 text-[28px] font-light tracking-[0.28em]">
              {data.inviteCode}
            </p>
            <button type="button" className="micro mt-4 cursor-pointer underline" onClick={copyCode}>
              {copied ? text.copied : text.copy}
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
              {text.createCode}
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
                {text.partnerCode}
              </label>
              <input
                id="invite-code"
                name="code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                maxLength={8}
                autoCapitalize="characters"
                spellCheck={false}
                placeholder={text.eightChars}
                className="field-input tracking-[0.2em]"
              />
              <button type="submit" className="btn-secondary mt-4" disabled={pending}>
                {text.join}
              </button>
            </form>
          </div>
        )}

        {data.inviteCode ? (
          <div className="mt-8">
            {confirmLeave ? (
              <div className="flex flex-col gap-3">
                <p className="text-[13px] font-light leading-6">
                  {text.leaveWarning}
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={pending}
                  onClick={() => run(leaveCouple)}
                >
                  {text.leave}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmLeave(false)}
                >
                  {text.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="micro cursor-pointer underline"
                onClick={() => setConfirmLeave(true)}
              >
                {text.leaveCouple}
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
        <h2 className="text-[13px] font-light uppercase">{text.deleteAccount}</h2>
        <p className="mt-4 text-[13px] font-light leading-6 text-[#555555]">
          {text.deleteWarning}
        </p>
        {confirmDelete ? (
          <form action={deleteAction} className="mt-6 flex flex-col gap-3">
            <p className="text-[13px] font-light leading-6">
              {text.cannotUndo}
            </p>
            {deleteState?.error ? (
              <p className="text-[12px] font-light text-[#e90d01]" role="alert">
                {deleteState.error}
              </p>
            ) : null}
            <button type="submit" className="btn-primary" disabled={deletePending}>
              {deletePending ? text.deleting : text.deleteForever}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setConfirmDelete(false)}
            >
              {text.cancel}
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="btn-secondary mt-6"
            onClick={() => setConfirmDelete(true)}
          >
            {text.deleteAccount}
          </button>
        )}
      </section>
    </div>
  );
}
