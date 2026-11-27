"use client";

import { useState } from "react";
import { parseMatchSides, teamInitial, teamLogoUrl } from "@/lib/logos";

export function TeamLogo({
  src,
  size,
  initial,
}: {
  src: string | null;
  size: number;
  initial?: string | null;
}) {
  // Kopplat till adressen: byts loggan blir ett tidigare fel ogiltigt.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc != null && failedSrc === src;
  const letter = teamInitial(initial);

  if (!src || failed) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-panel-2 font-semibold text-muted"
        style={{
          width: size,
          height: size,
          fontSize: Math.max(8, Math.round(size * 0.45)),
        }}
        aria-hidden
      >
        {letter}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className="shrink-0 object-contain"
      style={{ width: size, height: size }}
      onError={() => setFailedSrc(src)}
    />
  );
}

/**
 * Rund logotypbricka: loggan i en svag platta med luft runt om.
 *
 * Används i dashboardens täta listor ("Senaste resultat", "Matcher för dig")
 * där en naken logga på mörk bakgrund tappar kontur vid 18px.
 */
export function TeamCrest({
  logo,
  teamId,
  sport,
  name,
  size = 18,
}: {
  logo?: string | null;
  teamId?: number | null;
  sport?: string | null;
  name: string;
  size?: number;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[rgba(230,234,242,0.07)] p-[2px]"
      style={{ width: size, height: size }}
    >
      <TeamLogo
        src={teamLogoUrl(logo, teamId, sport)}
        size={size - 4}
        initial={name}
      />
    </span>
  );
}

/** En rad: [logga] Lag A – [logga] Lag B. En logga per lag, inte ett par. */
export function MatchLine({
  homeName,
  awayName,
  homeLogo,
  awayLogo,
  homeTeamId,
  awayTeamId,
  sport,
  size = 18,
}: {
  homeName: string;
  awayName: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  homeTeamId?: number | null;
  awayTeamId?: number | null;
  sport?: string | null;
  size?: number;
}) {
  return (
    <>
      <TeamCrest
        logo={homeLogo}
        teamId={homeTeamId}
        sport={sport}
        name={homeName}
        size={size}
      />
      <span className="min-w-0 truncate">{homeName}</span>
      <span className="shrink-0 text-[11.5px] text-faint">–</span>
      <TeamCrest
        logo={awayLogo}
        teamId={awayTeamId}
        sport={sport}
        name={awayName}
        size={size}
      />
      <span className="min-w-0 truncate">{awayName}</span>
    </>
  );
}

function TeamLine({
  name,
  logo,
  teamId,
  sport,
  size,
  score,
  showScore,
}: {
  name: string;
  logo?: string | null;
  teamId?: number | null;
  sport?: string | null;
  size: number;
  score?: number | null;
  showScore?: boolean;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <TeamLogo
        src={teamLogoUrl(logo, teamId, sport)}
        size={size}
        initial={name}
      />
      <span className="min-w-0 flex-1 truncate font-semibold leading-tight">
        {name}
      </span>
      {showScore ? (
        <span className="w-5 shrink-0 text-right font-mono-num font-bold leading-tight">
          {score ?? 0}
        </span>
      ) : null}
    </span>
  );
}

/** [logo A] Lag A – [logo B] Lag B */
export function MatchSides({
  homeName,
  awayName,
  homeLogo,
  awayLogo,
  homeTeamId,
  awayTeamId,
  sport,
  size = 22,
}: {
  homeName: string;
  awayName: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  homeTeamId?: number | null;
  awayTeamId?: number | null;
  sport?: string | null;
  size?: number;
}) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1.5">
      <TeamLogo
        src={teamLogoUrl(homeLogo, homeTeamId, sport)}
        size={size}
        initial={homeName}
      />
      <span className="min-w-0 truncate font-semibold">{homeName}</span>
      <span className="shrink-0 text-faint">–</span>
      <TeamLogo
        src={teamLogoUrl(awayLogo, awayTeamId, sport)}
        size={size}
        initial={awayName}
      />
      <span className="min-w-0 truncate font-semibold">{awayName}</span>
    </span>
  );
}

/** Hemma ovanför borta, logga till vänster om namnet. */
export function MatchStack({
  homeName,
  awayName,
  homeLogo,
  awayLogo,
  homeTeamId,
  awayTeamId,
  sport,
  size = 18,
  homeScore,
  awayScore,
  showScore = false,
}: {
  homeName: string;
  awayName: string;
  homeLogo?: string | null;
  awayLogo?: string | null;
  homeTeamId?: number | null;
  awayTeamId?: number | null;
  sport?: string | null;
  size?: number;
  homeScore?: number | null;
  awayScore?: number | null;
  showScore?: boolean;
}) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <TeamLine
        name={homeName}
        logo={homeLogo}
        teamId={homeTeamId}
        sport={sport}
        size={size}
        score={homeScore}
        showScore={showScore}
      />
      <TeamLine
        name={awayName}
        logo={awayLogo}
        teamId={awayTeamId}
        sport={sport}
        size={size}
        score={awayScore}
        showScore={showScore}
      />
    </span>
  );
}

/** Manuell match eller fri text: logga-platshållare med initialer när möjligt. */
export function ManualMatchLabel({
  match,
  size = 18,
  stacked = false,
  logos,
}: {
  match: string;
  /** Loggor uppslagna på lagnamn (manual-logos.ts), när de finns. */
  logos?: { home: string | null; away: string | null } | null;
  size?: number;
  stacked?: boolean;
}) {
  const sides = parseMatchSides(match);
  if (!sides) {
    return <span className="font-semibold text-text">{match}</span>;
  }
  if (stacked) {
    return (
      <MatchStack
        homeName={sides.home}
        awayName={sides.away}
        homeLogo={logos?.home}
        awayLogo={logos?.away}
        size={size}
      />
    );
  }
  return (
    <MatchSides
      homeName={sides.home}
      awayName={sides.away}
      homeLogo={logos?.home}
      awayLogo={logos?.away}
      size={size}
    />
  );
}
