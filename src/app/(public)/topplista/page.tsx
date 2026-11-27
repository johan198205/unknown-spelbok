import { PageBodyContent, PageIntro } from "@/components/content/PageIntro";
import { AdSlot } from "@/components/ui/AdSlot";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { getT } from "@/lib/texts/server";
import { computeStats } from "@/lib/utils";
import type { Bet } from "@/lib/types";
import { StickySelfRank } from "@/components/pwa/StickySelfRank";
import { TopListCard } from "@/components/topplista/TopListCard";
import { LeaderboardTable } from "@/components/topplista/LeaderboardTable";
import {
  betCountList,
  compareByQualifiedRoi,
  formList,
  highestWonOddsList,
  MIN_BETS_TOTAL,
  MIN_BETS_WEEK,
  MIN_WIN_STREAK,
  sheetNettoList,
  sheetRoiList,
  TOP_LIST_SIZE,
  WEEK_MS,
  type ToplistSheet,
} from "@/lib/toplists";

export default async function TopplistaPage() {
  const [profile, t] = await Promise.all([getProfile(), getT()]);
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  // Tävlingar är steg 2 och visas inte här — sidan är enbart topplistor.
  const { data: sheets } = await supabase
    .from("sheets")
    .select(
      "id, name, slug, user_id, currency, profiles(username, avatar_url), bets(stake, payout, result, odds, placed_at)"
    )
    .eq("is_public", true);

  const toplistSheets: ToplistSheet[] = (sheets || []).map((sheet) => ({
    id: sheet.id,
    name: sheet.name,
    slug: (sheet.slug as string | null) ?? null,
    owner:
      (sheet.profiles as unknown as { username: string } | null)?.username ||
      t("topplista.unknownOwner"),
    ownerAvatar:
      (sheet.profiles as unknown as { avatar_url: string | null } | null)
        ?.avatar_url ?? null,
    userId: sheet.user_id as string,
    bets: (sheet.bets || []) as Bet[],
  }));

  const board = toplistSheets
    .map((sheet) => ({
      id: sheet.id,
      name: sheet.name,
      owner: sheet.owner,
      ownerAvatar: sheet.ownerAvatar,
      userId: sheet.userId,
      href: sheet.slug ? `/s/${sheet.slug}` : null,
      ...computeStats(sheet.bets),
    }))
    .sort(compareByQualifiedRoi);
  // Huvudlistan visar bara topp 10.
  const topBoard = board.slice(0, TOP_LIST_SIZE);

  const weekStart = +new Date(nowIso) - WEEK_MS;
  const topLists = [
    {
      title: t("topplista.lists.roi.title"),
      subtitle: t("topplista.lists.roi.subtitle", { min: MIN_BETS_TOTAL }),
      entries: sheetRoiList(toplistSheets),
      empty: t("topplista.lists.roi.empty"),
    },
    {
      title: t("topplista.lists.week.title"),
      subtitle: t("topplista.lists.week.subtitle", { min: MIN_BETS_WEEK }),
      entries: sheetRoiList(toplistSheets, {
        since: weekStart,
        minBets: MIN_BETS_WEEK,
      }),
      empty: t("topplista.lists.week.empty"),
    },
    {
      title: t("topplista.lists.netto.title"),
      subtitle: t("topplista.lists.netto.subtitle"),
      entries: sheetNettoList(toplistSheets, {}, t),
      empty: t("topplista.lists.netto.empty"),
    },
    {
      title: t("topplista.lists.count.title"),
      subtitle: t("topplista.lists.count.subtitle"),
      entries: betCountList(toplistSheets),
      empty: t("topplista.lists.count.empty"),
    },
    {
      title: t("topplista.lists.form.title"),
      subtitle: t("topplista.lists.form.subtitle", { min: MIN_WIN_STREAK }),
      entries: formList(toplistSheets, t),
      empty: t("topplista.lists.form.empty", { min: MIN_WIN_STREAK }),
    },
    {
      title: t("topplista.lists.odds.title"),
      subtitle: t("topplista.lists.odds.subtitle"),
      entries: highestWonOddsList(toplistSheets),
      empty: t("topplista.lists.odds.empty"),
    },
  ];

  const selfIndex = profile
    ? board.findIndex((r) => r.userId === profile.id)
    : -1;
  const selfRow =
    selfIndex >= 0 ? { ...board[selfIndex], rank: selfIndex + 1 } : null;

  const rowAria = t("topplista.table.rowAria");

  // Inloggade får app-chromets <main> med px-4 runt sidan; utloggade har
  // ingen padding i den publika layouten och behöver egen sidmarginal.
  return (
    <div
      className={`animate-sbfade mx-auto max-w-[1180px] py-2 lg:px-7 lg:py-10 ${
        profile ? "px-1" : "px-5"
      }`}
    >
      <PageIntro slug="topplista" className="mb-5 lg:mb-6" />

      <AdSlot
        format="970x90"
        placement="topplista"
        className="mb-5 hidden lg:flex"
      />
      <AdSlot
        format="320x100"
        placement="topplista"
        className="mb-4 lg:hidden"
      />

      <LeaderboardTable rows={topBoard} selfUserId={profile?.id} />

      <section className="mt-6 pb-16 lg:mt-8">
        <h2 className="mb-1 font-display text-[20px] font-semibold lg:text-[24px]">
          {t("topplista.lists.title")}
        </h2>
        <p className="mb-4 text-[13.5px] text-muted">
          {t("topplista.lists.subtitle")}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {topLists.map((list) => (
            <TopListCard
              key={list.title}
              title={list.title}
              subtitle={list.subtitle}
              entries={list.entries}
              empty={list.empty}
              rowAria={rowAria}
            />
          ))}
        </div>
      </section>

      <PageBodyContent slug="topplista" className="mb-16" />

      {selfRow && selfIndex >= 5 ? (
        <StickySelfRank
          rank={selfRow.rank}
          name={selfRow.owner}
          netto={selfRow.netto}
        />
      ) : null}
    </div>
  );
}
