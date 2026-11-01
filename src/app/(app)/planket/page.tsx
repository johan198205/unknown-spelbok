import type { Metadata } from "next";
import { PageBodyContent, PageIntro } from "@/components/content/PageIntro";
import { PlanketFeed } from "@/components/planket/PlanketFeed";
import { PlanketSidebar } from "@/components/planket/PlanketSidebar";
import { BannerCreative, hasCreative } from "@/components/ui/AdSlot";
import { getBannersForPlacement } from "@/lib/banners";
import { getProfile } from "@/lib/auth";
import { fetchPlanketPage } from "@/lib/planket-server";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/texts/server";
import type { Bookmaker, Sheet } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("planket.meta.title"),
    description: t("planket.meta.description"),
  };
}

// Flödet ändras hela tiden och är personligt (egna reaktioner, egna
// ryggningar). Ingen cache.
export const dynamic = "force-dynamic";

export default async function PlanketPage() {
  const profile = await getProfile();
  const supabase = await createClient();

  const [page, sheetRows, bookRows, feedBanners] = await Promise.all([
    fetchPlanketPage(),
    profile
      ? supabase
          .from("sheets")
          .select("*")
          .eq("user_id", profile.id)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as Sheet[] }),
    profile
      ? supabase
          .from("bookmakers")
          .select("*")
          .eq("active", true)
          .order("rank")
          .order("name")
      : Promise.resolve({ data: [] as Bookmaker[] }),
    fetchFeedBanners(),
  ]);

  // Mobilens annonser i flödet, renderade här på servern och lämnade till
  // flödet som färdiga noder.
  const feedAds = feedBanners.map((banner) => (
    <BannerCreative key={banner.id} banner={banner} placement="planket" />
  ));

  const sheets = (sheetRows.data ?? []) as Sheet[];
  const bookmakers = (bookRows.data ?? []) as Bookmaker[];

  return (
    <>
      <PageIntro slug="planket" className="mb-4" />

      {/*
        Två fasta kolumner med 24 px mellanrum. Rubriken ligger ovanför båda,
        så första bannern börjar i linje med första rutan i flödet.

        Flödet fyller samma bredd som övriga sidor (layoutens 1360 px) och
        högerkolumnen är en banner bred (160 px) från lg.
        Högerkolumnen är annonsyta (160×600, se PlanketSidebar).
      */}
      <div className="flex w-full gap-6">
        <div className="w-full min-w-0 flex-1">

          <PlanketFeed
            initialPosts={page.posts}
            initialCursor={page.nextCursor}
            initialHasMore={page.hasMore}
            username={profile?.username ?? null}
            avatarUrl={profile?.avatar_url ?? null}
            sheets={sheets}
            bookmakers={bookmakers}
            isAuthenticated={!!profile}
            feedAds={feedAds}
          />
        </div>

        <PlanketSidebar />
      </div>

      <PageBodyContent slug="planket" className="mt-10" />
    </>
  );
}

/**
 * Annonserna i mobilflödet: Plankets egna 320×100 (eller äldre 300×250).
 * Tills sådana lagts in under /admin/banners lånas Topplistans 320×100 —
 * samma HTML-annons som där, i stället för en statisk exempelbild.
 */
async function fetchFeedBanners() {
  for (const [placement, format] of [
    ["planket", "320x100"],
    ["planket", "300x250"],
    ["topplista", "320x100"],
  ] as const) {
    const banners = (await getBannersForPlacement(placement, format)).filter(
      hasCreative
    );
    if (banners.length) return banners;
  }
  return [];
}
