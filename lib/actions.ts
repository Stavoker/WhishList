"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { messageFromError } from "@/lib/errors";
import { copy } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { fetchPreviewImage, normalizePublicUrl } from "@/lib/preview";
import { createClient } from "@/lib/supabase/server";

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  return { supabase, userId };
}

function cleanName(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export async function addWish(formData: FormData) {
  const text = copy(await getLocale());
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: text.signInRequired };

  const name = cleanName(formData.get("name"), 120);
  const url = normalizePublicUrl(String(formData.get("url") ?? ""));
  if (name.length < 1) return { error: text.enterWishName };
  if (!url) return { error: text.enterValidLink };

  const imageUrl = await fetchPreviewImage(url);
  const { error } = await supabase.from("wishlist_items").insert({
    user_id: userId,
    name,
    url: url.toString(),
    image_url: imageUrl,
  });

  if (error) return { error: text.couldNotAdd };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function deleteWish(id: string) {
  const text = copy(await getLocale());
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: text.signInRequired };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: text.couldNotDelete };

  const { error } = await supabase
    .from("wishlist_items")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) return { error: text.couldNotDelete };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function updateDisplayName(formData: FormData) {
  const text = copy(await getLocale());
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: text.signInRequired };

  const name = cleanName(formData.get("name"), 40);
  if (name.length < 1) return { error: text.enterDisplayName };

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: name })
    .eq("id", userId);

  if (error) return { error: text.couldNotSaveName };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function createCouple() {
  const text = copy(await getLocale());
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: text.signInRequired };

  const { error } = await supabase.rpc("create_couple");
  if (error) return { error: messageFromError(error, text.couldNotCreateCode, text) };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function joinCouple(formData: FormData) {
  const text = copy(await getLocale());
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: text.signInRequired };

  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  if (!/^[A-Z0-9]{8}$/.test(code)) {
    return { error: text.codeLength };
  }

  const { error } = await supabase.rpc("join_couple", { code });
  if (error) return { error: messageFromError(error, text.couldNotJoin, text) };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function leaveCouple() {
  const text = copy(await getLocale());
  const { supabase, userId } = await requireUser();
  if (!userId) return { error: text.signInRequired };

  const { error } = await supabase.rpc("leave_couple");
  if (error) return { error: messageFromError(error, text.couldNotLeave, text) };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function deleteAccount(previous: { error: string } | null) {
  const text = copy(await getLocale());
  const { supabase, userId } = await requireUser();
  if (!userId) return previous ?? { error: text.signInRequired };

  const { error } = await supabase.rpc("delete_own_account");
  if (error) {
    return { error: messageFromError(error, text.couldNotDeleteAccount, text) };
  }

  await supabase.auth.signOut();
  redirect("/");
}
