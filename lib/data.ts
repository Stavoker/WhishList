import { readFileSync } from "node:fs";
import path from "node:path";
import { isMissingSchema } from "@/lib/errors";
import { copy } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { createClient } from "@/lib/supabase/server";
import type { Person, ShopData, Wish } from "@/lib/types";

export type LoadResult =
  | { status: "guest" }
  | { status: "setup"; sql: string }
  | { status: "error"; message: string }
  | { status: "ready"; data: ShopData };

function schemaSql() {
  return readFileSync(path.join(process.cwd(), "supabase/schema.sql"), "utf8");
}

export async function loadShop(): Promise<LoadResult> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  if (!userId) return { status: "guest" };

  const email = typeof claims?.email === "string" ? claims.email : "";

  let profileQuery = await supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", userId)
    .maybeSingle();

  if (isMissingSchema(profileQuery.error)) {
    return { status: "setup", sql: schemaSql() };
  }

  if (!profileQuery.data && !profileQuery.error) {
    const ensured = await supabase.rpc("ensure_profile");
    if (isMissingSchema(ensured.error)) {
      return { status: "setup", sql: schemaSql() };
    }
    profileQuery = await supabase
      .from("profiles")
      .select("id, display_name")
      .eq("id", userId)
      .maybeSingle();
  }

  const text = copy(await getLocale());

  if (profileQuery.error || !profileQuery.data) {
    return {
      status: "error",
      message: text.couldNotLoadProfile,
    };
  }

  const me: Person = {
    id: profileQuery.data.id,
    displayName: profileQuery.data.display_name,
  };

  const membership = await supabase
    .from("couple_members")
    .select("couple_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (isMissingSchema(membership.error)) {
    return { status: "setup", sql: schemaSql() };
  }
  if (membership.error) {
    return { status: "error", message: text.couldNotLoadCouple };
  }

  let partner: Person | null = null;
  let inviteCode: string | null = null;
  const coupleId = membership.data?.couple_id;

  if (coupleId) {
    const [membersResult, coupleResult] = await Promise.all([
      supabase.from("couple_members").select("user_id").eq("couple_id", coupleId),
      supabase
        .from("couples")
        .select("invite_code")
        .eq("id", coupleId)
        .maybeSingle(),
    ]);

    inviteCode = coupleResult.data?.invite_code ?? null;
    const partnerId = membersResult.data?.find(
      (member) => member.user_id !== userId,
    )?.user_id;

    if (partnerId) {
      const partnerProfile = await supabase
        .from("profiles")
        .select("id, display_name")
        .eq("id", partnerId)
        .maybeSingle();

      if (partnerProfile.data) {
        partner = {
          id: partnerProfile.data.id,
          displayName: partnerProfile.data.display_name,
        };
      }
    }
  }

  const itemsResult = await supabase
    .from("wishlist_items")
    .select("id, user_id, name, url, image_url, created_at")
    .order("created_at", { ascending: false });

  if (isMissingSchema(itemsResult.error)) {
    return { status: "setup", sql: schemaSql() };
  }
  if (itemsResult.error) {
    return { status: "error", message: text.couldNotLoadWishlist };
  }

  const items: Wish[] = (itemsResult.data ?? []).map((item) => ({
    id: item.id,
    userId: item.user_id,
    name: item.name,
    url: item.url,
    imageUrl: item.image_url,
    createdAt: item.created_at,
  }));

  return {
    status: "ready",
    data: { me, email, partner, inviteCode, items },
  };
}
