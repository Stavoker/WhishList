"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authErrorMessage } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({
  mode,
  nextPath,
  notice,
}: {
  mode: "login" | "signup";
  nextPath: string;
  notice?: string;
}) {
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
      setError("Ім’я має бути від 1 до 40 символів");
      return;
    }
    if (!email.includes("@")) {
      setError("Вкажіть справжню адресу пошти");
      return;
    }
    if (password.length < 6) {
      setError("Пароль має містити щонайменше 6 символів");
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
        setError(authErrorMessage(signError.message));
        return;
      }
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setError("Акаунт із цією поштою вже існує. Увійдіть.");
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
        setError(authErrorMessage(signError.message));
        return;
      }
    }

    router.push(nextPath);
    router.refresh();
  }

  const title = mode === "login" ? "Увійти" : "Акаунт";

  if (sentTo) {
    return (
      <section className="mx-auto flex w-full max-w-md flex-col px-5 py-20">
        <h1 className="font-display text-[40px] italic leading-none">Лист надіслано</h1>
        <p className="mt-6 text-[13px] font-light leading-6 text-[#555555]">
          Відкрийте {sentTo} і підтвердьте акаунт. Після цього можна увійти.
        </p>
        <Link href="/login" className="btn-primary mt-8">
          Увійти
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-md flex-col px-5 py-20">
      <h1 className="font-display text-[40px] italic leading-none">{title}</h1>
      <p className="mt-4 text-[13px] font-light leading-6 text-[#555555]">
        {mode === "login"
          ? "Увійдіть, щоб відкрити вішліст."
          : "Ім’я бачить партнер. На пошту прийде лист для підтвердження."}
      </p>
      {notice ? (
        <p className="mt-6 text-[13px] font-light leading-6" role="status">
          {notice}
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
              Ім’я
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
          Пошта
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
          Пароль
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
          {pending ? "Зачекайте" : mode === "login" ? "Увійти" : "Створити акаунт"}
        </button>
      </form>
      <p className="mt-8 text-[13px] font-light">
        {mode === "login" ? (
          <>
            Немає акаунта?{" "}
            <Link href="/signup" className="underline">
              Створити
            </Link>
          </>
        ) : (
          <>
            Вже є акаунт?{" "}
            <Link href="/login" className="underline">
              Увійти
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
