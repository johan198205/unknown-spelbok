"use client";

import { useT } from "@/components/TextsProvider";
import { SettleStatusBadge } from "@/components/bets/SettleStatusBadge";
import { getBookmakerLogoUrl } from "@/lib/bookmakers";
import { parseMatchSides } from "@/lib/logos";
import { formatPick } from "@/lib/picks";
import {
  betBorderColor,
  planketKickoff,
  planketKr,
  planketOdds,
  postBookmakerHref,
  type PlanketPost,
} from "@/lib/planket";
import { settleChoiceOf } from "@/lib/settle-choices";
import type { BetResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  BookmakerPlate,
  FieldLabel,
  LeagueCrest,
  TeamRow,
} from "@/components/planket/Bits";

/**
 * Spelkortet i ett inlägg. Samma mörka, avgränsade rutor som Spreadsheets
 * kortvy — match, spel, insats, odds och status — men anpassat till
 * Plankets smalare kolumn. Ett och samma kort i desktop och mobil; rutorna
 * lägger sig tre i bredd när det finns plats och staplas annars.
 *
 * Kantlinjen bär statusen: grön vunnet, röd förlorat, grå öppet. Under
 * spelet visas samma statusruta som i spelboken; beloppet räknas inte ut
 * eftersom insats och odds redan står i kortet.
 */

type Sides = { home: string; away: string };

function sidesOf(post: PlanketPost): Sides {
  if (post.home_name && post.away_name) {
    return { home: post.home_name, away: post.away_name };
  }
  const parsed = post.bet_match ? parseMatchSides(post.bet_match) : null;
  return parsed ?? { home: post.bet_match ?? "", away: "" };
}

const BOX = "rounded-[11px] border border-line-soft bg-bg-soft px-[13px] py-2.5";

export function PostBetCard({ post }: { post: PlanketPost }) {
  const t = useT();
  const sides = sidesOf(post);
  const pick = formatPick(post.bet_pick);
  const odds = planketOdds(post.bet_odds);
  const stake = planketKr(Number(post.bet_stake ?? 0), { t });
  const kickoff = planketKickoff(post.kickoff, t);
  const status = settleChoiceOf({
    result: (post.bet_result ?? "open") as BetResult,
    is_push: post.bet_is_push,
  });
  const bookLogo = getBookmakerLogoUrl(post.bet_bookmaker_logo);
  const border = betBorderColor(post.bet_result);
  const bookHref = postBookmakerHref(post);

  return (
    <div
      className="mb-3 rounded-[12px] bg-panel p-3 lg:mb-[13px] lg:p-3.5"
      style={{ border: `1px solid ${border}` }}
    >
      {/* Huvudrad: liga och avspark */}
      <div className="flex min-w-0 items-center gap-2">
        <LeagueCrest
          logo={post.bet_league_logo}
          leagueId={post.bet_league_id}
          sport={post.bet_sport}
          name={post.bet_league}
          size={22}
        />
        <span className="min-w-0 flex-1 truncate text-[12.5px] text-[#8A94AB]">
          {[post.bet_league || "—", kickoff].filter(Boolean).join(" · ")}
        </span>
      </div>

      {/* Matchen */}
      <div className={cn(BOX, "mt-2.5 flex flex-col gap-2")}>
        <TeamRow
          name={sides.home}
          logo={post.home_logo}
          teamId={post.home_team_id}
          sport={post.bet_sport}
          size={22}
          textClass="text-[14.5px]"
        />
        {sides.away ? (
          <TeamRow
            name={sides.away}
            logo={post.away_logo}
            teamId={post.away_team_id}
            sport={post.bet_sport}
            size={22}
            textClass="text-[14.5px]"
          />
        ) : null}
      </div>

      {/* Spel, insats och odds. Spelnamn kan bli långa — rutan får brytas. */}
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className={cn(BOX, "col-span-2 sm:col-span-1")}>
          <FieldLabel>{t("planket.bet.market")}</FieldLabel>
          <div className="break-words text-[15px] font-bold leading-snug">{pick}</div>
        </div>
        <div className={BOX}>
          <FieldLabel>{t("planket.bet.stake")}</FieldLabel>
          <div className="whitespace-nowrap font-mono-num text-[14.5px] font-semibold tabular-nums">
            {stake}
          </div>
        </div>
        <div className={BOX}>
          <FieldLabel>{t("planket.bet.odds")}</FieldLabel>
          <div className="font-mono-num text-[14.5px] font-semibold tabular-nums">{odds}</div>
        </div>
      </div>

      {/* Status och spelbolag */}
      <div className="mt-3 flex items-center gap-3 border-t border-line-soft pt-3">
        <div className="min-w-0 flex-1">
          <SettleStatusBadge choice={status} />
        </div>
        <BookmakerLink href={bookHref} className="shrink-0">
          <BookmakerPlate
            name={post.bet_bookmaker_name}
            logoUrl={bookLogo}
            width={76}
            height={32}
          />
        </BookmakerLink>
      </div>
    </div>
  );
}

/** Spelbolagsloggan länkar alltid vidare via vår affiliate-länk. */
export function BookmakerLink({
  href,
  className,
  children,
}: {
  href: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  if (!href) return <span className={className}>{children}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener sponsored nofollow"
      className={cn("inline-flex no-underline transition-opacity hover:opacity-85", className)}
    >
      {children}
    </a>
  );
}
