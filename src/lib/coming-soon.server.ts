import { createClient as createServiceClient } from "@supabase/supabase-js";
import { parsePreviewAccess, PREVIEW_ACCESS_KEY } from "@/lib/coming-soon";

/**
 * Läser förhandsvisningskoden med service role — nyckeln är admin-only i
 * RLS. Håll modulen fri från next/headers så middleware kan importera den.
 */
export async function readPreviewCode(): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Utan service role går koden inte att läsa — då släpps bara admins in.
  if (!url || !serviceKey) return "";
  try {
    const service = createServiceClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await service
      .from("app_settings")
      .select("value")
      .eq("key", PREVIEW_ACCESS_KEY)
      .maybeSingle();
    return parsePreviewAccess(data?.value).code;
  } catch {
    return "";
  }
}

const CACHE_MS = 30_000;
let cache: { at: number; value: string } | null = null;

/** Middleware körs på varje request — cachea kort istället för att fråga varje gång. */
export async function fetchPreviewCodeCached(): Promise<string> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  const value = await readPreviewCode();
  cache = { at: Date.now(), value };
  return value;
}

