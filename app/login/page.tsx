import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Shell } from "@/components/shell";
import { loadShop } from "@/lib/data";
import { safeNext } from "@/lib/format";

export const metadata: Metadata = {
  title: "Увійти",
};

const notices: Record<string, string> = {
  link: "Посилання недійсне або застаріло. Спробуйте увійти ще раз.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNext(params.next);
  const result = await loadShop();
  if (result.status !== "guest") redirect(nextPath);

  return (
    <Shell signedIn={false}>
      <AuthForm
        mode="login"
        nextPath={nextPath}
        notice={params.error ? notices[params.error] : undefined}
      />
    </Shell>
  );
}
