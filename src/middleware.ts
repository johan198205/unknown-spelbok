import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  COMING_SOON_PATH,
  PREVIEW_COOKIE,
  PREVIEW_COOKIE_MAX_AGE,
  PREVIEW_PARAM,
  isComingSoonExempt,
  isValidPreviewCode,
} from "@/lib/coming-soon";
import { fetchPreviewCodeCached } from "@/lib/coming-soon.server";
import { fetchSiteSettingsCached } from "@/lib/site-settings";
import {
  ADMIN_AUTH_COOKIE,
  AUTH_SCOPE_HEADER,
  cookieOptionsFor,
  isAdminAuthPath,
  scopeForPath,
} from "@/lib/supabase/scope";

const MAINTENANCE_PATH = "/underhall";

/** Vägar som måste fungera även i underhållsläge (inlogg, admin, API, PWA). */
function isMaintenanceExempt(path: string) {
  return (
    path === MAINTENANCE_PATH ||
    path.startsWith("/admin") ||
    path.startsWith("/login") ||
    path.startsWith("/registrera") ||
    path.startsWith("/glomt-losenord") ||
    path.startsWith("/nytt-losenord") ||
    path.startsWith("/auth") ||
    path.startsWith("/api") ||
    path.startsWith("/go") ||
    path.startsWith("/offline")
  );
}

export async function middleware(request: NextRequest) {
  const scope = scopeForPath(request.nextUrl.pathname);

  /**
   * Request-headrar som skickas vidare till sidorna. Scope och x-pathname
   * sätts alltid här och kan därför aldrig komma från klienten. x-pathname
   * läses av (public)/layout.tsx för att välja appskal.
   */
  function forwardedHeaders() {
    const headers = new Headers(request.headers);
    headers.set(AUTH_SCOPE_HEADER, scope);
    headers.set("x-pathname", request.nextUrl.pathname);
    return headers;
  }

  function next() {
    const res = NextResponse.next({ request: { headers: forwardedHeaders() } });
    res.headers.set("x-pathname", request.nextUrl.pathname);
    return res;
  }

  function redirectKeepingCookies(url: URL) {
    const redirect = NextResponse.redirect(url);
    for (const cookie of supabaseResponse.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    return redirect;
  }

  let supabaseResponse = next();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: cookieOptionsFor(scope),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = next();
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isApp =
    path.startsWith("/hem") ||
    path.startsWith("/spelbok") ||
    // Planket går att läsa utan konto (servern läser flödet, se
    // planketReader). Att posta, reagera och kommentera kräver inloggning.
    path.startsWith("/statistik") ||
    path.startsWith("/tavlingar") ||
    path.startsWith("/installningar");
  const isAdmin = path === "/admin" || path.startsWith("/admin/");

  let role: string | null = null;
  async function loadRole() {
    if (!user || role !== null) return role;
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    role = profile?.role ?? "user";
    return role;
  }

  /**
   * null = besökaren får se sajten. /?kod=… med rätt kod sätter kakan och
   * skickar vidare till samma adress utan koden, så den inte ligger kvar i
   * historiken eller delas vidare av misstag.
   */
  async function comingSoonResponse(): Promise<NextResponse | null> {
    const code = await fetchPreviewCodeCached();
    const fromUrl = request.nextUrl.searchParams.get(PREVIEW_PARAM);

    if (fromUrl !== null && isValidPreviewCode(fromUrl, code)) {
      const url = request.nextUrl.clone();
      url.searchParams.delete(PREVIEW_PARAM);
      const redirect = redirectKeepingCookies(url);
      redirect.cookies.set(PREVIEW_COOKIE, code, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: PREVIEW_COOKIE_MAX_AGE,
      });
      return redirect;
    }

    if (isValidPreviewCode(request.cookies.get(PREVIEW_COOKIE)?.value, code)) {
      return null;
    }
    if ((await loadRole()) === "admin" || (await hasAdminSession(request))) {
      return null;
    }

    const url = request.nextUrl.clone();
    url.pathname = COMING_SOON_PATH;
    url.search = "";
    const rewrite = NextResponse.rewrite(url, {
      request: { headers: forwardedHeaders() },
    });
    for (const cookie of supabaseResponse.cookies.getAll()) {
      rewrite.cookies.set(cookie);
    }
    rewrite.headers.set("x-pathname", path);
    // Sökmotorer ska inte indexera kommer snart-sidan under sajtens adresser.
    rewrite.headers.set("X-Robots-Tag", "noindex, nofollow");
    return rewrite;
  }

  // Admin: egen session och egen inloggning, se lib/supabase/scope.ts.
  if (isAdmin) {
    const isAdminUser = !!user && (await loadRole()) === "admin";

    if (isAdminAuthPath(path)) {
      if (isAdminUser && path === "/admin/login") {
        const url = request.nextUrl.clone();
        url.pathname = "/admin";
        url.search = "";
        return redirectKeepingCookies(url);
      }
      return supabaseResponse;
    }

    if (!isAdminUser) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      const returnTo = path + (request.nextUrl.search || "");
      url.search = "";
      if (returnTo !== "/admin") url.searchParams.set("next", returnTo);
      return redirectKeepingCookies(url);
    }

    return supabaseResponse;
  }

  // Inloggade når startsidan via loggan precis som utloggade, men inlogg och
  // registrering skickar dem vidare till Hem.
  if (user && (path === "/login" || path === "/registrera")) {
    const url = request.nextUrl.clone();
    url.pathname = "/hem";
    url.search = "";
    return redirectKeepingCookies(url);
  }

  if (isApp && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    const returnTo = path + (request.nextUrl.search || "");
    url.search = "";
    url.searchParams.set("next", returnTo);
    return NextResponse.redirect(url);
  }

  // Kommer snart: sajten är inte släppt. Går före underhållsläget så att
  // bara admins och de med förhandsvisningskoden ens når inloggningen.
  if (!isComingSoonExempt(path)) {
    const site = await fetchSiteSettingsCached(supabase);
    if (site.coming_soon) {
      const blocked = await comingSoonResponse();
      if (blocked) return blocked;
    }
  }

  if (!isMaintenanceExempt(path)) {
    const site = await fetchSiteSettingsCached(supabase);

    // Tävlingar avstängda i inställningarna: sidan finns kvar men når ingen.
    if (!site.competitions_enabled && path.startsWith("/tavlingar")) {
      const url = request.nextUrl.clone();
      url.pathname = "/topplista";
      url.search = "";
      const redirect = NextResponse.redirect(url);
      for (const cookie of supabaseResponse.cookies.getAll()) {
        redirect.cookies.set(cookie);
      }
      return redirect;
    }

    if (
      site.maintenance &&
      (await loadRole()) !== "admin" &&
      !(await hasAdminSession(request))
    ) {
      const url = request.nextUrl.clone();
      url.pathname = MAINTENANCE_PATH;
      url.search = "";
      const rewrite = NextResponse.rewrite(url, {
        request: { headers: forwardedHeaders() },
      });
      // Behåll de uppdaterade sessionskakorna från getUser() ovan.
      for (const cookie of supabaseResponse.cookies.getAll()) {
        rewrite.cookies.set(cookie);
      }
      rewrite.headers.set("x-pathname", path);
      return rewrite;
    }
  }

  return supabaseResponse;
}

/**
 * Admin ska kunna se sajten i underhållsläge även när hen bara är inloggad
 * i admin. Kakorna skrivs aldrig tillbaka härifrån — adminsessionen förnyas
 * när admin själv används.
 */
async function hasAdminSession(request: NextRequest) {
  if (!request.cookies.getAll().some((c) => c.name.startsWith(ADMIN_AUTH_COOKIE))) {
    return false;
  }
  const admin = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: cookieOptionsFor("admin"),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {},
      },
    }
  );
  const {
    data: { user },
  } = await admin.auth.getUser();
  if (!user) return false;
  const { data: profile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  return profile?.role === "admin";
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|swe-worker|manifest\\.json|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
