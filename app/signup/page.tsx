import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Shell } from "@/components/shell";
import { loadShop } from "@/lib/data";
import { copy } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export async function generateMetadata() {
  return { title: copy(await getLocale()).createAccount };
}

export default async function SignupPage() {
  const result = await loadShop();
  if (result.status !== "guest") redirect("/");

  return (
    <Shell signedIn={false}>
      <AuthForm mode="signup" nextPath="/" />
    </Shell>
  );
}
