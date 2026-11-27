import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/texts/server";

/**
 * Länkarna i auth-mejlen landar här (se api/auth/send-email). verifyOtp
 * byter token_hash mot en session, så att man är inloggad direkt efter att
 * ha bekräftat kontot eller klickat på länken i glömt lösenord.
 */

const TYPES: EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

/** Bara interna vägar — annars kan ?next= skicka användaren till en annan sajt. */
function safeNext(raw: string | null, fallback: string) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const fallback = type === "recovery" ? "/nytt-losenord" : "/hem";
  const next = safeNext(searchParams.get("next"), fallback);

  if (tokenHash && type && TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  const t = await getT();
  const url = new URL(type === "recovery" ? "/glomt-losenord" : "/login", origin);
  url.searchParams.set("error", t("auth.link.expired"));
  return NextResponse.redirect(url);
}
