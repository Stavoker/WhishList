"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCopy } from "@/components/locale-provider";
import { authErrorMessage } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({
  mode,
  nextPath,
  linkError = false,
}: {
  mode: "login" | "signup";
  nextPath: string;
  linkError?: boolean;
}) {
  const text = useCopy();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(formData: FormData) {
    setError(null);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "")
      .replace(/\s+/g, " ")
      .trim();

    if (mode === "signup" && (name.length < 1 || name.length > 40)) {
      setError(text.nameLength);
      return;
    }
    if (!email.includes("@")) {
      setError(text.realEmail);
      return;
    }
    if (password.length < 6) {
      setError(text.passwordShort);
      return;
    }

    setPending(true);
    const supabase = createClient();

    if (mode === "signup") {
      const { data, error: signError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          data: { display_name: name },
        },
      });
      setPending(false);
      if (signError) {
        setError(authErrorMessage(signError.message, text));
        return;
      }
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setError(text.accountExistsLogin);
        return;
      }
      if (!data.session) {
        setSentTo(email);
        return;
      }
    } else {
      const { error: signError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      setPending(false);
      if (signError) {
        setError(authErrorMessage(signError.message, text));
        return;
      }
    }

    router.push(nextPath);
    router.refresh();
  }

  const title = mode === "login" ? text.signIn : text.account;

  if (sentTo) {
    return (
      <section className="mx-auto flex w-full max-w-md flex-col px-5 py-20">
        <h1 className="font-display text-[40px] italic leading-none">{text.letterSent}</h1>
        <p className="mt-6 text-[13px] font-light leading-6 text-[#555555]">
          {text.letterBody(sentTo)}
        </p>
        <Link href="/login" className="btn-primary mt-8">
          {text.signIn}
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-md flex-col px-5 py-20">
      <h1 className="font-display text-[40px] italic leading-none">{title}</h1>
      <p className="mt-4 text-[13px] font-light leading-6 text-[#555555]">
        {mode === "login" ? text.loginLead : text.signupLead}
      </p>
      {linkError ? (
        <p className="mt-6 text-[13px] font-light leading-6" role="status">
          {text.invalidLink}
        </p>
      ) : null}
      <form
        className="mt-10 flex flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          submit(new FormData(event.currentTarget));
        }}
      >
        {mode === "signup" ? (
          <>
            <label className="field-label" htmlFor="name">
              {text.displayName}
            </label>
            <input
              id="name"
              name="name"
              required
              maxLength={40}
              autoComplete="name"
              className="field-input"
            />
          </>
        ) : null}
        <label className={`field-label ${mode === "signup" ? "mt-6" : ""}`} htmlFor="email">
          {text.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="field-input"
        />
        <label className="field-label mt-6" htmlFor="password">
          {text.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className="field-input"
        />
        {error ? (
          <p className="mt-4 text-[12px] font-light text-[#e90d01]" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn-primary mt-8" disabled={pending}>
          {pending ? text.wait : mode === "login" ? text.signIn : text.createAccount}
        </button>
      </form>
      <p className="mt-8 text-[13px] font-light">
        {mode === "login" ? (
          <>
            {text.noAccount}{" "}
            <Link href="/signup" className="underline">
              {text.create}
            </Link>
          </>
        ) : (
          <>
            {text.hasAccount}{" "}
            <Link href="/login" className="underline">
              {text.signIn}
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
