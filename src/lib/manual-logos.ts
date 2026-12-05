import type { SupabaseClient } from "@supabase/supabase-js";
import {
  leagueByName,
  leagueLogoUrl,
  nhlTeamLogo,
  normalizeTeamName,
  parseMatchSides,
  stripTrailingMarket,
  teamLogoUrl,
  teamNameCandidates,
} from "@/lib/logos";
import { after } from "next/server";
import {
  clientForSport,
  PAID_REQUESTS_PER_MINUTE,
  type ApiSportsClient,
  type ApiTeam,
  type ApiTeamItem,
} from "@/lib/apisports";
import { findSport, isSportSlug, SPORTS } from "@/lib/sports";
import { createAdminClient } from "@/lib/supabase/admin";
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
    if (!list.some((h) => h.sport === hit.sport && h.id === hit.id))
      list.push(hit);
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
    const hits = leagueNameCandidates(name).flatMap(
      (candidate) => byName.get(normalizeTeamName(candidate)) ?? [],
    );
    const fixed = leagueByName(name);
    const fixedHit = fixed
      ? {
          id: fixed.leagueId,
          sport: fixed.sport,
          logo: leagueLogoUrl(null, fixed.leagueId, fixed.sport),
        }
      : null;
    // Samma liganamn finns i flera sporter (Eliteserien i fotboll och hockey,
    // Nations League även i volleyboll). Ordning: spelets egen sport, den
    // fasta listan, fotboll, och sist vad som helst.
    return (
      (wanted && hits.find((h) => h.sport === wanted)) ||
      (wanted && fixedHit?.sport === wanted ? fixedHit : null) ||
      fixedHit ||
      hits.find((h) => h.sport === "football") ||
      hits[0] ||
      null
    );
  };
}

/** Ligaloggor för spel utan kopplad match som saknar sparad logga. */
type LeagueLookup = Awaited<ReturnType<typeof resolveLeagues>>;

function attachLeagueLogos<T extends Bet>(
  bets: T[],
  lookup: LeagueLookup,
): T[] {
  const needs = (bet: T) =>
    !bet.fixtures && !bet.league_logo && bet.league_id == null && !!bet.league;
  return bets.map((bet) => {
    if (!needs(bet)) return bet;
    const hit = lookup(bet.league, bet.sport);
    return hit?.logo ? { ...bet, league_logo: hit.logo } : bet;
  });
}

/** Lag- och ligaloggor för spel utan kopplad match. */
export async function attachManualLogos<T extends Bet>(
  supabase: AnyClient,
  bets: T[],
): Promise<T[]> {
  const leagueNames = [
    ...new Set(
      bets
        .filter((b) => !b.fixtures && b.league)
        .map((b) => b.league as string),
    ),
  ];
  const leagues = await resolveLeagues(supabase, leagueNames);
  return attachTeamLogos(supabase, attachLeagueLogos(bets, leagues), leagues);
}

/** Kortare namn än så ("Roma") gissas inte, där blir för många nära träffar. */
const FUZZY_MIN_LENGTH = 6;
const FUZZY_MAX_DISTANCE = 2;
/** Tak för antalet uppslag per sidvisning. */
const FUZZY_MAX_NAMES = 20;

/** Antal tecken som måste läggas till, tas bort eller bytas (Levenshtein). */
function editDistance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > FUZZY_MAX_DISTANCE) return Infinity;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = row;
  }
  return prev[b.length];
}

/**
 * Sporten i en api-sports-logga: ".../basketball/leagues/12.png". Importen
 * sparar ligaloggan, så den visar sporten även när spelet står som fotboll.
 */
function sportFromLogo(url: string | null | undefined) {
  const media = url?.match(/media\.api-sports\.io\/([a-z-]+)\/leagues\//)?.[1];
  return media ? (SPORTS.find((s) => s.media === media)?.slug ?? null) : null;
}

/** Tak för antalet api-anrop per sidvisning; resten tas vid nästa. */
const DISCOVER_MAX_PER_VIEW = 10;
const DISCOVER_MISS_TTL_MS = 24 * 60 * 60 * 1000;
const DISCOVER_ERROR_TTL_MS = 10 * 60 * 1000;
const DISCOVER_PENDING_MS = 5 * 60 * 1000;
/** Lag api-sports inte hittade, per serverinstans, så de inte frågas om igen. */
const discoverMisses = new Map<string, number>();

/**
 * Slår upp lag i api-sports (/teams?search=) och sparar träffarna i `teams`
 * med service role. Körs i after(), utanför sidans svarstid.
 */
async function discoverTeams(items: Array<{ name: string; sport: string }>) {
  const now = Date.now();
  const todo = items
    .map(({ name, sport }) => ({
      sport,
      clean: stripTrailingMarket(name),
      key: `${sport}:${normalizeTeamName(name)}`,
    }))
    .filter(({ key }) => (discoverMisses.get(key) ?? 0) < now)
    .slice(0, DISCOVER_MAX_PER_VIEW);
  if (!todo.length || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  // Markeras direkt så att samtidiga sidvisningar inte frågar om samma lag.
  for (const { key } of todo)
    discoverMisses.set(key, now + DISCOVER_PENDING_MS);

  const rows: Array<{
    id: number;
    sport: string;
    name: string;
    logo_url: string;
  }> = [];
  // En klient per sport, så att dess takt per minut gäller alla anrop.
  const clients = new Map<string, ApiSportsClient>();
  for (const { sport, clean, key } of todo) {
    const query = normalizeTeamName(clean);
    if (query.length < 3 || !isSportSlug(sport)) continue;
    try {
      let api = clients.get(sport);
      if (!api) {
        api = clientForSport(
          sport,
          { get: (k) => process.env[k] },
          { maxPerMinute: PAID_REQUESTS_PER_MINUTE },
        );
        clients.set(sport, api);
      }
      // Fotboll svarar med { team: {…} }, hockey och basket med lagen direkt.
      const fetchTeams = async (params: Record<string, string>) =>
        (await api!.get<ApiTeamItem | ApiTeam>("/teams", params)).map((item) =>
          "team" in item ? item.team : item,
        );
      // Bara exakta namnträffar: "Nations" ska inte bli första bästa lag.
      const wanted = teamNameCandidates(clean).map(normalizeTeamName);
      const pick = (teams: ApiTeam[]) =>
        teams.find((t) => wanted.includes(normalizeTeamName(t.name)));
      // Fritextsökningen fungerar olika i olika sporter; exakt namn som reserv.
      const hit =
        pick(await fetchTeams({ search: query }).catch(() => [])) ??
        pick(await fetchTeams({ name: clean }));
      if (hit?.logo) {
        discoverMisses.delete(key);
        rows.push({
          id: hit.id,
          sport,
          name: hit.name,
          logo_url: hit.logo,
        });
      } else {
        discoverMisses.set(key, now + DISCOVER_MISS_TTL_MS);
      }
    } catch {
      // Kvoten slut eller API:t nere: initialer nu, nytt försök senare.
      discoverMisses.set(key, now + DISCOVER_ERROR_TTL_MS);
    }
  }

  if (rows.length) {
    await createAdminClient()
      .from("teams")
      .upsert(
        rows.map((r) => ({ ...r, updated_at: new Date().toISOString() })),
        { onConflict: "id,sport" },
      );
  }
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
  bets: T[],
  leagues: LeagueLookup,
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
        key.endsWith(`:${normalizeTeamName(name)}`),
      ),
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
      teamId: number | null,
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

  // Samma lagnamn kan finnas i flera sporter (Djurgården) — sporten avgör.
  // En känd liga avgör sporten. Manuella spel står ofta som fotboll även när
  // ligan är NBA; finns ligan i spelets egen sport väljs den (resolveLeagues).
  const sportOf = (bet: Bet) =>
    sportFromLogo(bet.league_logo) ??
    leagues(bet.league, bet.sport)?.sport ??
    findSport(bet.sport)?.slug ??
    "football";
  const exact = (name: string, sport: string) => {
    for (const candidate of teamNameCandidates(name)) {
      const hit = byName.get(`${sport}:${normalizeTeamName(candidate)}`);
      if (hit) return hit.logo;
    }
    return null;
  };

  // Felstavningar ("Machester United"): lag med samma början i katalogen
  // jämförs bokstav för bokstav, och ett nära nog namn räknas som träff.
  const unresolved = new Map<string, { name: string; sport: string }>();
  for (const bet of manual) {
    const sides = parseMatchSides(bet.match);
    if (!sides) continue;
    const sport = sportOf(bet);
    for (const name of [sides.home, sides.away]) {
      if (nhlTeamLogo(name, bet) || exact(name, sport)) continue;
      unresolved.set(`${sport}:${normalizeTeamName(name)}`, { name, sport });
    }
  }
  await Promise.all(
    [...unresolved.entries()]
      .filter(
        ([, { name }]) =>
          normalizeTeamName(stripTrailingMarket(name)).length >=
          FUZZY_MIN_LENGTH,
      )
      .slice(0, FUZZY_MAX_NAMES)
      .map(async ([key, { name, sport }]) => {
        const norm = normalizeTeamName(stripTrailingMarket(name));
        const { data } = await supabase
          .from("teams")
          .select("name, logo_url")
          .eq("sport", sport)
          .ilike("name", `${name.trim().slice(0, 3)}%`)
          .not("logo_url", "is", null)
          .limit(300);
        let best: { logo: string; distance: number } | null = null;
        for (const row of (data || []) as Array<{
          name: string;
          logo_url: string;
        }>) {
          const distance = editDistance(norm, normalizeTeamName(row.name));
          if (
            distance <= FUZZY_MAX_DISTANCE &&
            (!best || distance < best.distance)
          ) {
            best = { logo: row.logo_url, distance };
          }
        }
        if (best) byName.set(key, { logo: best.logo, sport });
      }),
  );

  // Lag som inte finns lokalt (landslag, NBA, lag i ligor som inte synkas)
  // slås upp i api-sports efter att sidan skickats och sparas i
  // lagkatalogen. Loggan syns från nästa sidvisning.
  const stillMissing = [...unresolved.entries()]
    .filter(([key]) => !byName.has(key))
    .map(([, v]) => v);
  if (stillMissing.length) after(() => discoverTeams(stillMissing));

  const lookup = (name: string, bet: Bet) =>
    nhlTeamLogo(name, bet) ?? exact(name, sportOf(bet));

  return bets.map((bet) => {
    if (bet.fixtures) return bet;
    const sides = parseMatchSides(bet.match);
    if (!sides) return bet;
    const home = lookup(sides.home, bet);
    const away = lookup(sides.away, bet);
    return home || away ? { ...bet, manual_logos: { home, away } } : bet;
  });
}
