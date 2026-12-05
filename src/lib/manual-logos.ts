import type { SupabaseClient } from "@supabase/supabase-js";
import {
  leagueByName,
  leagueLogoUrl,
  nhlTeamLogo,
  normalizeTeamName,
  parseMatchSides,
  teamLogoUrl,
  teamNameCandidates,
} from "@/lib/logos";
import { findSport } from "@/lib/sports";
import type { Bet } from "@/lib/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any, any, any>;

type LeagueHit = { id: number; sport: string; logo: string | null };

/** "Champions League" heter "UEFA Champions League" i api-sports, och tvärtom. */
function leagueNameCandidates(name: string) {
  const trimmed = name.trim();
  const out = new Set([trimmed]);
  if (/^uefa\s+/i.test(trimmed)) out.add(trimmed.replace(/^uefa\s+/i, ""));
  else out.add(`UEFA ${trimmed}`);
  return [...out];
}

/**
 * Ligor på namn, för spel utan kopplad match. Först bland ligorna appen
 * synkar (active_leagues), sedan i matchtabellen, som har alla ligor synken
 * någon gång hämtat i alla sporter, och sist i den fasta namnlistan.
 * Returnerar en uppslagsfunktion: (liganamn, sport?) → liga eller null.
 */
export async function resolveLeagues(supabase: AnyClient, names: string[]) {
  const byName = new Map<string, LeagueHit[]>();
  const add = (name: string, hit: LeagueHit) => {
    const key = normalizeTeamName(name);
    const list = byName.get(key) ?? [];
    if (!list.some((h) => h.sport === hit.sport && h.id === hit.id)) list.push(hit);
    byName.set(key, list);
  };

  const candidates = [...new Set(names.flatMap(leagueNameCandidates))];
  for (let i = 0; i < candidates.length; i += 150) {
    const { data } = await supabase
      .from("active_leagues")
      .select("league_id, name, sport, logo_url")
      .in("name", candidates.slice(i, i + 150));
    for (const row of (data || []) as Array<{
      league_id: number;
      name: string;
      sport: string;
      logo_url: string | null;
    }>) {
      add(row.name, {
        id: row.league_id,
        sport: row.sport,
        logo: leagueLogoUrl(row.logo_url, row.league_id, row.sport),
      });
    }
  }

  const missing = candidates.filter((n) => !byName.has(normalizeTeamName(n)));
  for (let i = 0; i < missing.length; i += 100) {
    const { data } = await supabase
      .from("fixtures")
      .select("sport, league_name, league_id, league_logo")
      .in("league_name", missing.slice(i, i + 100))
      .limit(1000);
    for (const row of (data || []) as Array<{
      sport: string;
      league_name: string;
      league_id: number;
      league_logo: string | null;
    }>) {
      add(row.league_name, {
        id: row.league_id,
        sport: row.sport,
        logo: leagueLogoUrl(row.league_logo, row.league_id, row.sport),
      });
    }
  }

  return (name: string | null | undefined, sport?: string | null) => {
    if (!name) return null;
    const wanted = findSport(sport)?.slug;
    for (const candidate of leagueNameCandidates(name)) {
      const hits = byName.get(normalizeTeamName(candidate));
      if (!hits?.length) continue;
      // Samma liganamn kan finnas i flera sporter — sporten avgör.
      return (wanted && hits.find((h) => h.sport === wanted)) || hits[0];
    }
    const fixed = leagueByName(name);
    return fixed
      ? {
          id: fixed.leagueId,
          sport: fixed.sport,
          logo: leagueLogoUrl(null, fixed.leagueId, fixed.sport),
        }
      : null;
  };
}

/** Ligaloggor för spel utan kopplad match som saknar sparad logga. */
async function attachLeagueLogos<T extends Bet>(
  supabase: AnyClient,
  bets: T[]
): Promise<T[]> {
  const needs = (bet: T) =>
    !bet.fixtures && !bet.league_logo && bet.league_id == null && !!bet.league;
  const names = [...new Set(bets.filter(needs).map((b) => b.league as string))];
  if (!names.length) return bets;
  const lookup = await resolveLeagues(supabase, names);
  return bets.map((bet) => {
    if (!needs(bet)) return bet;
    const hit = lookup(bet.league, bet.sport);
    return hit?.logo ? { ...bet, league_logo: hit.logo } : bet;
  });
}

/** Lag- och ligaloggor för spel utan kopplad match. */
export async function attachManualLogos<T extends Bet>(
  supabase: AnyClient,
  bets: T[]
): Promise<T[]> {
  return attachTeamLogos(supabase, await attachLeagueLogos(supabase, bets));
}

/**
 * Lagloggor för spel utan kopplad match — manuellt inlagda och importerade.
 * De har bara "Hemma – Borta" i klartext, så lagen slås upp på namnet: NHL
 * via NHL:s logofiler och övriga i lagkatalogen `teams`, som synken fyller på
 * varje gång matchdata hämtas. Gamla spel får alltså loggor i efterhand när
 * lagen dyker upp där. Saknas laget blir det initialer som förut.
 */
async function attachTeamLogos<T extends Bet>(
  supabase: AnyClient,
  bets: T[]
): Promise<T[]> {
  const manual = bets.filter((b) => !b.fixtures);
  if (!manual.length) return bets;

  const names = new Set<string>();
  for (const bet of manual) {
    const sides = parseMatchSides(bet.match);
    if (sides) {
      for (const name of teamNameCandidates(sides.home)) names.add(name);
      for (const name of teamNameCandidates(sides.away)) names.add(name);
    }
  }
  if (!names.size) return bets;

  const byName = new Map<string, { logo: string; sport: string }>();
  // I omgångar så att långa spelböcker inte spräcker URL-längden.
  const list = [...names];
  const rows: unknown[] = [];
  for (let i = 0; i < list.length; i += 150) {
    const { data } = await supabase
      .from("teams")
      .select("name, sport, logo_url")
      .in("name", list.slice(i, i + 150))
      .not("logo_url", "is", null);
    rows.push(...(data || []));
  }
  for (const row of rows as Array<{
    name: string;
    sport: string;
    logo_url: string;
  }>) {
    byName.set(`${row.sport}:${normalizeTeamName(row.name)}`, {
      logo: row.logo_url,
      sport: row.sport,
    });
  }

  // Lagkatalogen fylls bara av fotbollssynken. Hockey, basket m.fl. har sina
  // lag och loggor bara i matchtabellen, så namn som saknas slås upp där.
  const missing = list.filter(
    (name) =>
      ![...byName.keys()].some((key) =>
        key.endsWith(`:${normalizeTeamName(name)}`)
      )
  );
  for (let i = 0; i < missing.length; i += 100) {
    const chunk = missing.slice(i, i + 100);
    const [home, away] = await Promise.all([
      supabase
        .from("fixtures")
        .select("sport, home_team, home_logo, home_team_id")
        .in("home_team", chunk)
        .limit(500),
      supabase
        .from("fixtures")
        .select("sport, away_team, away_logo, away_team_id")
        .in("away_team", chunk)
        .limit(500),
    ]);
    const add = (
      sport: string,
      name: string,
      logo: string | null,
      teamId: number | null
    ) => {
      const key = `${sport}:${normalizeTeamName(name)}`;
      if (byName.has(key)) return;
      const url = teamLogoUrl(logo, teamId, sport);
      if (url) byName.set(key, { logo: url, sport });
    };
    for (const row of (home.data || []) as Array<{
      sport: string;
      home_team: string;
      home_logo: string | null;
      home_team_id: number | null;
    }>) {
      add(row.sport, row.home_team, row.home_logo, row.home_team_id);
    }
    for (const row of (away.data || []) as Array<{
      sport: string;
      away_team: string;
      away_logo: string | null;
      away_team_id: number | null;
    }>) {
      add(row.sport, row.away_team, row.away_logo, row.away_team_id);
    }
  }

  const lookup = (name: string, bet: Bet) => {
    const nhl = nhlTeamLogo(name, bet);
    if (nhl) return nhl;
    // Samma lagnamn kan finnas i flera sporter (Djurgården) — sporten avgör.
    const sport =
      findSport(bet.sport)?.slug ?? leagueByName(bet.league)?.sport ?? "football";
    for (const candidate of teamNameCandidates(name)) {
      const hit = byName.get(`${sport}:${normalizeTeamName(candidate)}`);
      if (hit) return hit.logo;
    }
    return null;
  };

  return bets.map((bet) => {
    if (bet.fixtures) return bet;
    const sides = parseMatchSides(bet.match);
    if (!sides) return bet;
    const home = lookup(sides.home, bet);
    const away = lookup(sides.away, bet);
    return home || away ? { ...bet, manual_logos: { home, away } } : bet;
  });
}
