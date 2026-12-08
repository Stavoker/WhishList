import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Shell } from "@/components/shell";
import { loadShop } from "@/lib/data";
import { safeNext } from "@/lib/format";
import { copy } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export async function generateMetadata() {
  return { title: copy(await getLocale()).signIn };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNext(params.next);
  const text = copy(await getLocale());
  const result = await loadShop();
  if (result.status !== "guest") redirect(nextPath);

  return (
    <Shell signedIn={false}>
      <AuthForm
        mode="login"
        nextPath={nextPath}
        notice={params.error === "link" ? text.invalidLink : undefined}
      />
    </Shell>
  );
}
