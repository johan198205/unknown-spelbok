import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  codeEmail,
  confirmSignupEmail,
  emailChangeEmail,
  magicLinkEmail,
  resetPasswordEmail,
} from "@/lib/mail/auth-emails";
import { sendMail, siteUrl, type MailMessage } from "@/lib/mail/resend";

/**
 * Supabase Send Email Hook. Supabase skickar inga egna auth-mejl när hooken
 * är påslagen, utan anropar den här routen och vi skickar ett mejl i
 * Spelbokens stil via Resend.
 *
 * Slås på i Supabase: Authentication → Hooks → Send Email Hook → HTTPS,
 * URL https://<sajten>/api/auth/send-email. Hemligheten som visas där
 * (v1,whsec_…) läggs i SEND_EMAIL_HOOK_SECRET.
 *
 * Länkarna går till /auth/confirm på sajten, som verifierar token_hash med
 * verifyOtp. Det fungerar även om mejlet öppnas i en annan webbläsare än den
 * man registrerade sig i, vilket PKCE-flödet via /auth/v1/verify inte gör.
 */

export const runtime = "nodejs";

type HookPayload = {
  user: {
    id: string;
    email: string;
    new_email?: string;
    user_metadata?: { username?: string; full_name?: string; name?: string };
  };
  email_data: {
    token: string;
    token_hash: string;
    redirect_to: string;
    email_action_type: string;
    site_url: string;
    token_new: string;
    token_hash_new: string;
    old_email?: string;
  };
};

/** Standard Webhooks: HMAC-SHA256 över "id.timestamp.body". */
function verifySignature(body: string, headers: Headers, secret: string) {
  const id = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const signatures = headers.get("webhook-signature");
  if (!id || !timestamp || !signatures) return false;

  // Gamla anrop släpps inte igenom, så ett avlyssnat anrop kan inte spelas upp igen.
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 5 * 60) {
    return false;
  }

  const key = Buffer.from(secret.replace(/^v1,whsec_/, ""), "base64");
  const expected = createHmac("sha256", key)
    .update(`${id}.${timestamp}.${body}`)
    .digest();

  return signatures.split(" ").some((part) => {
    const [version, sig] = part.split(",");
    if (version !== "v1" || !sig) return false;
    const given = Buffer.from(sig, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

/** Bara interna vägar, samma regel som /auth/callback. */
function nextFrom(redirectTo: string, site: string, fallback: string) {
  try {
    const url = new URL(redirectTo);
    // spelboken.com och www.spelboken.com är samma sajt.
    const host = (h: string) => h.replace(/^www\./, "");
    if (host(url.hostname) !== host(new URL(site).hostname)) return fallback;
    // Formulären skickar redirect_to=/auth/callback?next=…; annars är
    // redirect_to själva målsidan.
    const raw =
      url.pathname.startsWith("/auth/")
        ? url.searchParams.get("next")
        : url.pathname + url.search;
    if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
    return raw;
  } catch {
    return fallback;
  }
}

function confirmLink(
  site: string,
  tokenHash: string,
  type: string,
  next: string
) {
  const url = new URL("/auth/confirm", site);
  url.searchParams.set("token_hash", tokenHash);
  url.searchParams.set("type", type);
  url.searchParams.set("next", next);
  return url.toString();
}

function buildMessages(payload: HookPayload): MailMessage[] {
  const { user, email_data: d } = payload;
  const site = siteUrl();
  const username =
    user.user_metadata?.username ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    null;
  const base = { to: user.email, username, siteUrl: site };

  switch (d.email_action_type) {
    case "signup":
      return [
        confirmSignupEmail({
          ...base,
          link: confirmLink(site, d.token_hash, "signup", nextFrom(d.redirect_to, site, "/hem")),
        }),
      ];

    case "recovery":
      return [
        resetPasswordEmail({
          ...base,
          link: confirmLink(site, d.token_hash, "recovery", "/nytt-losenord"),
        }),
      ];

    case "magiclink":
      return [
        magicLinkEmail({
          ...base,
          link: confirmLink(site, d.token_hash, "magiclink", nextFrom(d.redirect_to, site, "/hem")),
        }),
      ];

    case "invite":
      // Inbjudna har inget lösenord än: samma väg som glömt lösenord.
      return [
        confirmSignupEmail({
          ...base,
          link: confirmLink(site, d.token_hash, "invite", "/nytt-losenord"),
        }),
      ];

    case "email_change": {
      const newEmail = user.new_email || "";
      const next = "/installningar";
      // Fälten heter tvärtom av bakåtkompatibilitet: token_hash_new hör till
      // den nuvarande adressen och token_hash till den nya.
      if (d.token_hash && d.token_hash_new) {
        return [
          emailChangeEmail({
            ...base,
            newEmail,
            toCurrent: true,
            link: confirmLink(site, d.token_hash_new, "email_change", next),
          }),
          emailChangeEmail({
            ...base,
            to: newEmail,
            newEmail,
            toCurrent: false,
            link: confirmLink(site, d.token_hash, "email_change", next),
          }),
        ];
      }
      return [
        emailChangeEmail({
          ...base,
          to: newEmail || user.email,
          newEmail,
          toCurrent: false,
          link: confirmLink(site, d.token_hash || d.token_hash_new, "email_change", next),
        }),
      ];
    }

    case "reauthentication":
    case "email":
      return [codeEmail({ ...base, code: d.token })];

    default:
      // Säkerhetsnotiserna ska vara avslagna i Supabase. Lösenord bytt
      // skickar vi själva (notifyPasswordChanged), annars kom det två mejl.
      console.warn("[send-email] okänd typ", d.email_action_type);
      return [];
  }
}

export async function POST(request: Request) {
  const secret = process.env.SEND_EMAIL_HOOK_SECRET;
  if (!secret) {
    console.error("[send-email] SEND_EMAIL_HOOK_SECRET saknas");
    return NextResponse.json(
      { error: { http_code: 500, message: "Hook not configured" } },
      { status: 500 }
    );
  }

  const body = await request.text();
  if (!verifySignature(body, request.headers, secret)) {
    return NextResponse.json(
      { error: { http_code: 401, message: "Invalid signature" } },
      { status: 401 }
    );
  }

  let payload: HookPayload;
  try {
    payload = JSON.parse(body) as HookPayload;
  } catch {
    return NextResponse.json(
      { error: { http_code: 400, message: "Invalid payload" } },
      { status: 400 }
    );
  }

  const messages = buildMessages(payload).filter((m) => m.to);
  const results = await Promise.all(messages.map(sendMail));
  const failed = results.find((r) => !r.ok);

  // Ett fel här visas för användaren i formuläret, så att hen inte väntar
  // på ett mejl som aldrig kommer.
  if (failed && !failed.ok) {
    return NextResponse.json(
      { error: { http_code: 502, message: "Kunde inte skicka mejlet. Försök igen om en stund." } },
      { status: 502 }
    );
  }

  return NextResponse.json({});
}
