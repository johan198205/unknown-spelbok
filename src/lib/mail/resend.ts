/**
 * Utskick via Resend. Används av auth-mejlen (bekräfta konto, glömt
 * lösenord, lösenord bytt, konto avslutat) som Supabase lämnar över till
 * oss via Send Email Hook, se app/api/auth/send-email/route.ts.
 */

export const SITE_NAME = "Spelboken";

/** Avsändaren måste ligga på en domän som är verifierad i Resend. */
export const AUTH_MAIL_FROM =
  process.env.AUTH_MAIL_FROM || "Spelboken <noreply@spelboken.com>";

/** Svar på auth-mejlen hamnar i supportens inkorg i stället för noreply. */
export const AUTH_MAIL_REPLY_TO =
  process.env.AUTH_MAIL_REPLY_TO || "hej@spelbok.se";

/**
 * Publik adress till sajten, utan avslutande snedstreck. Hooken får med
 * ett site_url från Supabase, men det är Supabases egen API-adress
 * (…supabase.co/auth/v1) och kan inte användas för länkar eller bilder.
 *
 * spelboken.com skickar vidare till www, och den omdirigeringen bryter
 * bilder i flera mejlklienter — så den kala domänen skrivs om till www.
 */
export function siteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "https://www.spelboken.com";
  return raw
    .replace(/\/+$/, "")
    .replace(/^https:\/\/spelboken\.com$/, "https://www.spelboken.com");
}

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export async function sendMail(
  msg: MailMessage
): Promise<{ ok: true; id?: string } | { ok: false; error: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("[mail] RESEND_API_KEY saknas — mejlet skickades inte.");
    return { ok: false, error: "missing_api_key" };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: AUTH_MAIL_FROM,
      to: [msg.to],
      reply_to: AUTH_MAIL_REPLY_TO,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("[mail] resend", res.status, body);
    return { ok: false, error: `resend_${res.status}` };
  }
  const data = (await res.json().catch(() => ({}))) as { id?: string };
  return { ok: true, id: data.id };
}
