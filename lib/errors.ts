import type { Copy } from "@/lib/i18n";

const DATABASE_KEYS = [
  ["already_paired", "alreadyPaired"],
  ["invalid_code", "invalidCode"],
  ["couple_full", "coupleFull"],
  ["not_authenticated", "signInRequired"],
  ["try_again", "tryAgain"],
] as const;

export function messageFromError(
  error: { message?: string } | null,
  fallback: string,
  text: Copy,
) {
  const message = error?.message ?? "";
  for (const [key, label] of DATABASE_KEYS) {
    if (message.includes(key)) return text[label];
  }
  return fallback;
}

export function isMissingSchema(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "PGRST205" ||
    error.code === "PGRST202" ||
    error.code === "42P01" ||
    error.code === "42883" ||
    /schema cache|does not exist|could not find the (table|function)/i.test(
      message,
    )
  );
}

export function authErrorMessage(message: string, text: Copy) {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login")) return text.invalidLogin;
  if (lower.includes("email not confirmed")) return text.confirmEmail;
  if (lower.includes("user already registered")) return text.accountExists;
  if (lower.includes("password")) return text.passwordShort;
  if (
    lower.includes("unable to validate email") ||
    lower.includes("invalid email") ||
    (lower.includes("email") && lower.includes("invalid"))
  ) {
    return text.realEmail;
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return text.rateLimit;
  }
  if (lower.includes("redirect")) return text.redirectUrls;
  return text.tryAgain;
}
