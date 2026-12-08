const DATABASE_MESSAGES: Record<string, string> = {
  already_paired: "Ви вже у парі",
  invalid_code: "Невірний код",
  couple_full: "До цього вішліста вже приєдналися двоє",
  not_authenticated: "Потрібно увійти",
  try_again: "Не вдалося. Спробуйте ще раз",
};

export function messageFromError(
  error: { message?: string } | null,
  fallback: string,
) {
  const message = error?.message ?? "";
  for (const [key, value] of Object.entries(DATABASE_MESSAGES)) {
    if (message.includes(key)) return value;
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

export function authErrorMessage(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login")) return "Невірна пошта або пароль";
  if (lower.includes("email not confirmed")) {
    return "Спочатку підтвердьте пошту — лист уже має бути у скриньці";
  }
  if (lower.includes("user already registered")) {
    return "Акаунт із цією поштою вже існує";
  }
  if (lower.includes("password")) {
    return "Пароль має містити щонайменше 6 символів";
  }
  if (
    lower.includes("unable to validate email") ||
    lower.includes("invalid email") ||
    (lower.includes("email") && lower.includes("invalid"))
  ) {
    return "Вкажіть справжню адресу пошти";
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return "Забагато спроб. Спробуйте трохи згодом";
  }
  if (lower.includes("redirect")) {
    return "У Supabase додайте http://localhost:3000/** до Redirect URLs";
  }
  return "Не вдалося. Спробуйте ще раз";
}
