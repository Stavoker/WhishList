import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountPanel } from "@/components/account-panel";
import { SetupNotice } from "@/components/setup-notice";
import { Shell } from "@/components/shell";
import { loadShop } from "@/lib/data";

export const metadata: Metadata = {
  title: "Акаунт",
};

export default async function AccountPage() {
  const result = await loadShop();
  if (result.status === "guest") redirect("/login?next=/account");

  if (result.status === "setup") {
    return (
      <Shell signedIn>
        <SetupNotice sql={result.sql} />
      </Shell>
    );
  }

  if (result.status === "error") {
    return (
      <Shell signedIn>
        <section className="page-wrap py-24">
          <h1 className="font-display text-5xl italic">Помилка</h1>
          <p className="mt-4 text-[13px] font-light text-[#555555]">
            {result.message}
          </p>
        </section>
      </Shell>
    );
  }

  return (
    <Shell signedIn>
      <AccountPanel data={result.data} />
    </Shell>
  );
}
