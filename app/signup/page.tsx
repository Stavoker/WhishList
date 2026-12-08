import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { Shell } from "@/components/shell";
import { loadShop } from "@/lib/data";

export const metadata: Metadata = {
  title: "Створити акаунт",
};

export default async function SignupPage() {
  const result = await loadShop();
  if (result.status !== "guest") redirect("/");

  return (
    <Shell signedIn={false}>
      <AuthForm mode="signup" nextPath="/" />
    </Shell>
  );
}
