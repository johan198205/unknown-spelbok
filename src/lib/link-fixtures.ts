import { ensureFixturesForDate } from "@/lib/ensure-fixtures";
import {
  editDistance,
  GUESS_SPORTS,
  leagueByName,
  normalizeTeamName,
  parseMatchSides,
  sportFromLogo,
  stripTrailingMarket,
  teamNameCandidates,
} from "@/lib/logos";
import { findSport, isSportSlug, sportDef, type SportSlug } from "@/lib/sports";
import {
  addStockholmDays,
  stockholmDayBounds,
  stockholmYmd,
} from "@/lib/stockholm";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Kopplar spel utan match (importerade och manuellt inlagda) till rätt match
 * i fixtures, utifrån sport, datum och lagnamn. Då får spelet lagens och
 * ligans loggor, rätt sport och, om det är orättat, automatisk rättning.
 *
 * Kopplingen görs med UPDATE, aldrig vid INSERT: triggern som sätter
 * logged_before_kickoff körs bara vid insert, så ett spel som kopplas i
 * efterhand förblir overifierat (null) och kan aldrig få verifieringsbadgen.
 */

export type LinkableBet = {
  id: string;
  match: string;
  sport: string | null;
  league: string | null;
  league_logo: string | null;
  placed_at: string;
};

type FixtureRow = {
  fixture_id: number;
  home_name: string | null;
  away_name: string | null;
  kickoff: string;
  sport: string;
};

/** Sport-dygn som får hämtas från api-sports per körning. */
const MAX_DAYS_PER_RUN = 6;
const MISS_TTL_MS = 24 * 60 * 60 * 1000;
/** Spel som inte gick att koppla, per serverinstans, så de inte provas om direkt. */
const misses = new Map<string, number>();

/** Spelets sport, eller null när den är okänd ("Annat") — då får lagen avgöra. */
function betSport(bet: LinkableBet): SportSlug | null {
  const slug =
    sportFromLogo(bet.league_logo) ??
    findSport(bet.sport)?.slug ??
    leagueByName(bet.league)?.sport ??
    null;
  return slug && isSportSlug(slug) ? slug : null;
}

/** Hela ord i det kortare namnet finns i det längre: "Fenerbahce" ⊂ "Fenerbahce Istanbul". */
function containsWords(a: string, b: string) {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < 4) return false;
  const words = new Set(long.split(" "));
  return short.split(" ").every((w) => words.has(w));
}

function sameTeam(betName: string, fixtureName: string | null) {
  const target = normalizeTeamName(fixtureName);
  if (!target) return false;
  return teamNameCandidates(betName).some((candidate) => {
    const name = normalizeTeamName(candidate);
    if (!name) return false;
    if (name === target) return true;
    if (
      Math.min(name.length, target.length) >= 6 &&
      editDistance(name, target) <= 2
    ) {
      return true;
    }
    return containsWords(name, target);
  });
}

function exactTeam(betName: string, fixtureName: string | null) {
  const target = normalizeTeamName(fixtureName);
  if (!target) return false;
  return teamNameCandidates(betName).some(
    (c) => normalizeTeamName(c) === target
  );
}

/**
 * Matchen för ett spel bland dygnets matcher, eller null. Lagen får stå i
 * omvänd ordning. Flera träffar avgörs av exakta namn; annars ingen koppling.
 */
function findFixture(
  sides: { home: string; away: string },
  fixtures: FixtureRow[]
): FixtureRow | null {
  const home = stripTrailingMarket(sides.home);
  const away = stripTrailingMarket(sides.away);
  const hits = fixtures.filter(
    (f) =>
      (sameTeam(home, f.home_name) && sameTeam(away, f.away_name)) ||
      (sameTeam(home, f.away_name) && sameTeam(away, f.home_name))
  );
  if (hits.length <= 1) return hits[0] ?? null;
  const exact = hits.filter(
    (f) =>
      (exactTeam(home, f.home_name) && exactTeam(away, f.away_name)) ||
      (exactTeam(home, f.away_name) && exactTeam(away, f.home_name))
  );
  return exact.length === 1 ? exact[0] : null;
}

/** Längsta ordet i lagnamnet, för en grov sökning i fixtures. */
function searchWord(name: string) {
  return (
    stripTrailingMarket(name)
      .split(/\s+/)
      .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ""))
      .filter((w) => w.length >= 3)
      .sort((a, b) => b.length - a.length)[0] ?? null
  );
}

/**
 * Matcher i tidsfönstret där något av lagen liknar spelets lag. Räcker att
 * ett lag träffar, så att en felstavning i det andra inte stoppar kopplingen.
 */
async function candidateFixtures(
  admin: ReturnType<typeof createAdminClient>,
  sports: readonly SportSlug[],
  from: string,
  to: string,
  sides: { home: string; away: string }
): Promise<FixtureRow[]> {
  const words = [searchWord(sides.home), searchWord(sides.away)].filter(
    (w): w is string => !!w
  );
  if (!words.length) return [];
  const filter = words
    .flatMap((w) => [`home_name.ilike.%${w}%`, `away_name.ilike.%${w}%`])
    .join(",");
  const { data } = await admin
    .from("fixtures")
    .select("fixture_id, home_name, away_name, kickoff, sport")
    // fixtures.sport lagras som UI-etikett ("Fotboll"), inte som slug.
    .in(
      "sport",
      sports.map((s) => sportDef(s).label)
    )
    .gte("kickoff", from)
    .lt("kickoff", to)
    .or(filter)
    .limit(200);
  return (data ?? []) as FixtureRow[];
}

/**
 * Kopplar så många av spelen som ryms i en körning. Tänkt att köras i
 * after(), utanför sidans svarstid. Returnerar antalet kopplade spel.
 */
export async function linkBetsToFixtures(bets: LinkableBet[]): Promise<number> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return 0;
  const now = Date.now();

  // Spelen grupperas per sport och dygn så att varje dygn läses en gång.
  const groups = new Map<
    string,
    {
      sport: SportSlug | null;
      ymd: string;
      bets: Array<{ id: string; home: string; away: string }>;
    }
  >();
  for (const bet of bets) {
    if ((misses.get(bet.id) ?? 0) > now) continue;
    const sides = parseMatchSides(bet.match);
    if (!sides) continue;
    const sport = betSport(bet);
    const ymd = stockholmYmd(new Date(bet.placed_at));
    const key = `${sport ?? "any"}:${ymd}`;
    const group = groups.get(key) ?? { sport, ymd, bets: [] };
    group.bets.push({ id: bet.id, ...sides });
    groups.set(key, group);
  }
  if (!groups.size) return 0;

  const admin = createAdminClient();
  let linked = 0;

  for (const { sport, ymd, bets: dayBets } of [...groups.values()].slice(
    0,
    MAX_DAYS_PER_RUN
  )) {
    let pending = dayBets;
    // Okänd sport: dygnet hämtas i fotboll, hockey och basket.
    const sports: readonly SportSlug[] = sport ? [sport] : GUESS_SPORTS;
    // Först spelets dygn. Importens datum kan vara avspark i annan tidszon
    // eller dagen spelet lades, så grannygnen tas om matchen inte hittas.
    for (const days of [
      [ymd],
      [addStockholmDays(ymd, -1), addStockholmDays(ymd, 1)],
    ]) {
      if (!pending.length) break;
      try {
        for (const day of days) {
          for (const s of sports) await ensureFixturesForDate(day, s);
        }
      } catch (err) {
        console.error("link-fixtures: hämtning", sport, ymd, err);
        break;
      }
      const from = stockholmDayBounds(addStockholmDays(ymd, -1)).from;
      const to = stockholmDayBounds(addStockholmDays(ymd, 1)).to;
      const left: typeof pending = [];
      for (const bet of pending) {
        const hit = findFixture(
          bet,
          await candidateFixtures(admin, sports, from, to, bet)
        );
        if (!hit) {
          left.push(bet);
          continue;
        }
        const { error } = await admin
          .from("bets")
          // Okänd sport får matchens sport, så statistik och filter stämmer.
          .update(
            sport
              ? { fixture_id: hit.fixture_id }
              : { fixture_id: hit.fixture_id, sport: sportDef(hit.sport).slug }
          )
          .eq("id", bet.id)
          .is("fixture_id", null);
        if (error)
          console.error("link-fixtures: koppling", bet.id, error.message);
        else linked += 1;
      }
      pending = left;
    }
    for (const bet of pending) misses.set(bet.id, now + MISS_TTL_MS);
    console.info(
      `link-fixtures: ${sport ?? "okänd sport"} ${ymd} kopplade ${dayBets.length - pending.length} av ${dayBets.length}`
    );
  }
  return linked;
}
