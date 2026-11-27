import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookieOptionsFor, scopeForPath, type AuthScope } from "./scope";

const clients: Partial<Record<AuthScope, SupabaseClient>> = {};

/**
 * Webbläsarklienten läser samma session som sidan den körs på: under /admin
 * adminsessionen (egen kaka, se scope.ts), annars spelbokens. Utan det körde
 * t.ex. bilduppladdningar i admin som spelbokens konto och nekades av RLS.
 * En klient per del, eftersom man kan växla mellan dem utan omladdning.
 */
export function createClient() {
  const scope: AuthScope =
    typeof window === "undefined" ? "app" : scopeForPath(window.location.pathname);
  const existing = clients[scope];
  if (existing) return existing;
  const client = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookieOptions: cookieOptionsFor(scope), isSingleton: false }
  );
  if (typeof window !== "undefined") clients[scope] = client;
  return client;
}
