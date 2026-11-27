/**
 * Kommer snart-läget: sajten är inte släppt och besökare ser /kommer-snart.
 * Admins och den som har förhandsvisningskoden kommer förbi.
 *
 * Koden ligger i app_settings under en egen nyckel ('preview_access') och
 * inte i 'site', eftersom 'site' är läsbar för anonyma besökare. Nyckeln
 * omfattas bara av adminpolicyn, så middleware läser den med service role
 * (coming-soon.server.ts). Den här filen importeras även av admin-formuläret
 * och får inte dra in något serverspecifikt.
 */

export const COMING_SOON_PATH = "/kommer-snart";
export const PREVIEW_ACCESS_KEY = "preview_access";
export const PREVIEW_COOKIE = "spelbok-preview";
/** Länken /?kod=… släpper in besökaren och sätter kakan. */
export const PREVIEW_PARAM = "kod";
export const PREVIEW_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export type PreviewAccess = { code: string };

/** Jämförs utan blanksteg och skiftläge, så koden tål att skrivas för hand. */
export function normalizePreviewCode(code: string) {
  return code.replace(/\s+/g, "").toLowerCase().slice(0, 64);
}

export function parsePreviewAccess(value: unknown): PreviewAccess {
  const raw = (value ?? {}) as Record<string, unknown>;
  return {
    code:
      typeof raw.code === "string" ? normalizePreviewCode(raw.code) : "",
  };
}

/** Utan förväxlingsbara tecken (0/o, 1/l/i) så koden går att läsa upp. */
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function generatePreviewCode(length = 10) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join(
    ""
  );
}

/** Vägar som måste fungera även när sajten inte är släppt. */
export function isComingSoonExempt(path: string) {
  return (
    path === COMING_SOON_PATH ||
    path.startsWith("/admin") ||
    path.startsWith("/auth") ||
    path.startsWith("/api") ||
    path.startsWith("/offline")
  );
}

/** Tom kod i inställningarna släpper aldrig in någon. */
export function isValidPreviewCode(candidate: string | undefined, code: string) {
  if (!code || !candidate) return false;
  return normalizePreviewCode(candidate) === code;
}
