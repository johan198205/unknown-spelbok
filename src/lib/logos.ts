import { SPORTS, sportDef } from "@/lib/sports";

function isHockey(sport?: string | null) {
  return (sport || "").toLowerCase().includes("hockey");
}

/** Mappen på media.api-sports.io. MMA har fighters i stället för lag. */
function mediaPath(
  sport: string | null | undefined,
  kind: "teams" | "leagues",
) {
  const def = sportDef(sport);
  if (def.slug === "mma" && kind === "teams") return "mma/fighters";
  return `${def.media}/${kind}`;
}

/** Fallback när fixtures-cachen saknar logo_url men har team-id. */
export function teamLogoUrl(
  logo: string | null | undefined,
  teamId: number | null | undefined,
  sport?: string | null,
) {
  if (logo) return logo;
  if (teamId == null) return null;
  return `https://media.api-sports.io/${mediaPath(sport, "teams")}/${teamId}.png`;
}

/** Fallback när fixtures-cachen saknar league_logo men har league_id. */
export function leagueLogoUrl(
  logo: string | null | undefined,
  leagueId: number | null | undefined,
  sport?: string | null,
) {
  if (logo) return logo;
  // MMA har inga ligor (id 0) — ingen logga hellre än en trasig.
  if (leagueId == null || leagueId === 0) return null;
  return `https://media.api-sports.io/${mediaPath(sport, "leagues")}/${leagueId}.png`;
}

/** Första bokstaven i lagnamn (platshållare när logo saknas). */
export function teamInitial(name: string | null | undefined) {
  const letter = (name || "").trim().charAt(0);
  return letter ? letter.toUpperCase() : "?";
}

/**
 * Deterministiska tvåbokstavs-initialer från liganamn.
 * "Allsvenskan" → "AL", "Champions League" → "CL".
 * Aldrig sportkod (FB) — samma liga ger alltid samma initialer.
 */
export function leagueInitials(name: string | null | undefined) {
  const parts = (name || "")
    .trim()
    .replace(/[^\wÅÄÖåäö\s]/gi, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/** Logga för en bet-rad: sparad kolumn, annars via kopplad fixture. */
export function betLeagueLogo(bet: {
  league?: string | null;
  league_logo?: string | null;
  league_id?: number | null;
  sport?: string | null;
  fixtures?: {
    league_logo?: string | null;
    league_id?: number | null;
    sport?: string | null;
  } | null;
}) {
  return (
    leagueLogoUrl(
      bet.league_logo ?? bet.fixtures?.league_logo,
      bet.league_id ?? bet.fixtures?.league_id,
      bet.sport ?? bet.fixtures?.sport,
    ) ?? leagueLogoByName(bet.league)
  );
}

/** Delar "Hemma – Borta" / "Hemma - Borta" för manuella matcher. */
export function parseMatchSides(match: string) {
  const parts = match.split(/\s+[–−-]\s+/);
  if (parts.length < 2) return null;
  const home = parts[0]?.trim();
  const away = parts.slice(1).join(" – ").trim();
  if (!home || !away) return null;
  return { home, away };
}

/** Primärt datum i sheet: matchavspark, annars när spelet loggades. */
export function betDisplayDate(bet: {
  placed_at: string;
  fixtures?: { kickoff?: string | null } | null;
}) {
  return bet.fixtures?.kickoff || bet.placed_at;
}

/**
 * True om spelet får raderas (före avspark). Saknad kickoff → tillåt (manuell
 * match). Spel som kopplats till en match i efterhand (import) har
 * logged_before_kickoff null och får raderas som förut.
 */
export function canDeleteBet(bet: {
  fixtures?: { kickoff?: string | null } | null;
  logged_before_kickoff?: boolean | null;
}) {
  if (bet.logged_before_kickoff == null) return true;
  const kickoffIso = bet.fixtures?.kickoff;
  if (!kickoffIso) return true;
  const kickoff = new Date(kickoffIso).getTime();
  if (!Number.isFinite(kickoff)) return true;
  return kickoff > Date.now();
}

/* ── Loggor för spel utan kopplad match (manuella och importerade) ──────────
   De har bara lag- och liganamn i klartext. Ligan slås upp på namnet och
   NHL-lagen på NHL:s egna logofiler. Övriga lag slås upp i lagkatalogen och
   i matchtabellen på servern (se manual-logos.ts). */

function normName(value: string | null | undefined) {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Liganamn (normaliserat) → [sport, api-sports-id]. */
const LEAGUE_BY_NAME: Record<
  string,
  [sport: "hockey" | "football", id: number]
> = {
  nhl: ["hockey", 57],
  "national hockey league": ["hockey", 57],
  shl: ["hockey", 47],
  "svenska hockeyligan": ["hockey", 47],
  "premier league": ["football", 39],
  epl: ["football", 39],
  championship: ["football", 40],
  "fa cup": ["football", 45],
  "fa cupen": ["football", 45],
  "la liga": ["football", 140],
  laliga: ["football", 140],
  "serie a": ["football", 135],
  bundesliga: ["football", 78],
  "ligue 1": ["football", 61],
  eredivisie: ["football", 88],
  "primeira liga": ["football", 94],
  allsvenskan: ["football", 113],
  superettan: ["football", 114],
  "svenska cupen": ["football", 115],
  eliteserien: ["football", 103],
  superligaen: ["football", 119],
  "champions league": ["football", 2],
  "uefa champions league": ["football", 2],
  "europa league": ["football", 3],
  "uefa europa league": ["football", 3],
  "conference league": ["football", 848],
  "uefa europa conference league": ["football", 848],
  "uefa nations league": ["football", 5],
  "nations league": ["football", 5],
  "wc qualification uefa": ["football", 32],
  "world cup qualification europe": ["football", 32],
  "world cup qualification uefa": ["football", 32],
  "vm kval": ["football", 32],
  "world cup": ["football", 1],
  vm: ["football", 1],
  em: ["football", 4],
  "euro championship": ["football", 4],
  mls: ["football", 253],
};

/** Ligans api-sports-id och sport utifrån namnet, eller null. */
export function leagueByName(name: string | null | undefined) {
  const hit = LEAGUE_BY_NAME[normName(name)];
  return hit ? { sport: hit[0], leagueId: hit[1] } : null;
}

/** Ligalogga utifrån namnet, för spel som saknar league_id. */
export function leagueLogoByName(name: string | null | undefined) {
  const hit = leagueByName(name);
  return hit ? leagueLogoUrl(null, hit.leagueId, hit.sport) : null;
}

/** Loggor som är mörka på genomskinlig botten och försvinner mot mörk yta. */
export function needsLightBackdrop(src: string | null | undefined) {
  return !!src && /\/hockey\/leagues\/47\.png$/.test(src);
}

/** NHL-lag → lagkod i NHL:s logofiler. Både fullt namn och kortnamn. */
const NHL_TEAMS: Array<[code: string, names: string[]]> = [
  ["ANA", ["anaheim ducks", "anaheim", "ducks"]],
  ["BOS", ["boston bruins", "boston", "bruins"]],
  ["BUF", ["buffalo sabres", "buffalo", "sabres"]],
  ["CGY", ["calgary flames", "calgary", "flames"]],
  ["CAR", ["carolina hurricanes", "carolina", "hurricanes"]],
  ["CHI", ["chicago blackhawks", "chicago", "blackhawks"]],
  ["COL", ["colorado avalanche", "colorado", "avalanche"]],
  ["CBJ", ["columbus blue jackets", "columbus", "blue jackets"]],
  ["DAL", ["dallas stars", "dallas", "stars"]],
  ["DET", ["detroit red wings", "detroit", "red wings"]],
  ["EDM", ["edmonton oilers", "edmonton", "oilers"]],
  ["FLA", ["florida panthers", "florida", "panthers"]],
  ["LAK", ["los angeles kings", "la kings", "los angeles", "kings"]],
  ["MIN", ["minnesota wild", "minnesota", "wild"]],
  ["MTL", ["montreal canadiens", "montreal", "canadiens"]],
  ["NSH", ["nashville predators", "nashville", "predators"]],
  ["NJD", ["new jersey devils", "new jersey", "devils"]],
  ["NYI", ["new york islanders", "ny islanders", "islanders"]],
  ["NYR", ["new york rangers", "ny rangers", "rangers"]],
  ["OTT", ["ottawa senators", "ottawa", "senators"]],
  ["PHI", ["philadelphia flyers", "philadelphia", "flyers"]],
  ["PIT", ["pittsburgh penguins", "pittsburgh", "penguins"]],
  ["SJS", ["san jose sharks", "san jose", "sharks"]],
  ["SEA", ["seattle kraken", "seattle", "kraken"]],
  ["STL", ["st louis blues", "st louis", "blues"]],
  ["TBL", ["tampa bay lightning", "tampa bay", "tampa", "lightning"]],
  ["TOR", ["toronto maple leafs", "toronto", "maple leafs"]],
  ["UTA", ["utah hockey club", "utah mammoth", "utah hc", "utah"]],
  ["VAN", ["vancouver canucks", "vancouver", "canucks"]],
  ["VGK", ["vegas golden knights", "vegas", "golden knights"]],
  ["WSH", ["washington capitals", "washington", "capitals"]],
  ["WPG", ["winnipeg jets", "winnipeg", "jets"]],
];

const NHL_BY_NAME = new Map(
  NHL_TEAMS.flatMap(([code, names]) => names.map((n) => [n, code] as const)),
);

/** NHL-lagets logga, bara när spelet gäller hockey eller NHL. */
export function nhlTeamLogo(
  name: string | null | undefined,
  context: { sport?: string | null; league?: string | null },
) {
  const league = leagueByName(context.league);
  const hockey = isHockey(context.sport) || league?.sport === "hockey";
  if (!hockey) return null;
  // Ett SHL-spel med "Rangers" ska inte få New York Rangers logga.
  if (league && league.leagueId !== 57) return null;
  const code = NHL_BY_NAME.get(normName(name));
  return code
    ? `https://assets.nhle.com/logos/nhl/svg/${code}_light.svg`
    : null;
}

export { normName as normalizeTeamName };

/**
 * Smeknamn och förkortningar → namnen i lagkatalogen (api-sports). Spel som
 * skrivs in för hand eller tolkas från bild heter ofta "Man United" eller
 * "PSG", medan katalogen har "Manchester United" och "Paris Saint Germain".
 * Nycklarna är normaliserade (normName).
 */
const TEAM_ALIASES: Record<string, string[]> = {
  "man united": ["Manchester United"],
  "man utd": ["Manchester United"],
  "manchester utd": ["Manchester United"],
  "man city": ["Manchester City"],
  spurs: ["Tottenham"],
  "tottenham hotspur": ["Tottenham"],
  "newcastle united": ["Newcastle"],
  "newcastle utd": ["Newcastle"],
  "west ham united": ["West Ham"],
  "brighton hove albion": ["Brighton"],
  "brighton and hove albion": ["Brighton"],
  wolverhampton: ["Wolves"],
  "wolverhampton wanderers": ["Wolves"],
  "nottm forest": ["Nottingham Forest"],
  nottingham: ["Nottingham Forest"],
  "leeds united": ["Leeds"],
  "leicester city": ["Leicester"],
  "ipswich town": ["Ipswich"],
  "coventry city": ["Coventry"],
  "sheffield united": ["Sheffield Utd"],
  "sheffield wednesday": ["Sheffield Wednesday"],
  psg: ["Paris Saint Germain"],
  "paris sg": ["Paris Saint Germain"],
  "paris saint-germain": ["Paris Saint Germain"],
  roma: ["AS Roma"],
  milan: ["AC Milan"],
  inter: ["Inter"],
  "inter milan": ["Inter"],
  internazionale: ["Inter"],
  juve: ["Juventus"],
  napoli: ["Napoli"],
  "atl madrid": ["Atletico Madrid"],
  "atl. madrid": ["Atletico Madrid"],
  atletico: ["Atletico Madrid"],
  "atletico de madrid": ["Atletico Madrid"],
  barca: ["Barcelona"],
  "fc barcelona": ["Barcelona"],
  bayern: ["Bayern München", "Bayern Munich"],
  "bayern munich": ["Bayern München"],
  "bayern munchen": ["Bayern München"],
  dortmund: ["Borussia Dortmund"],
  bvb: ["Borussia Dortmund"],
  leverkusen: ["Bayer Leverkusen"],
  leipzig: ["RB Leipzig"],
  frankfurt: ["Eintracht Frankfurt"],
  gladbach: ["Borussia Mönchengladbach"],
  stuttgart: ["VfB Stuttgart"],
  sporting: ["Sporting CP"],
  "sporting lissabon": ["Sporting CP"],
  "sporting lisbon": ["Sporting CP"],
  porto: ["FC Porto"],
  benfica: ["Benfica"],
  psv: ["PSV Eindhoven"],
  lyon: ["Lyon", "Olympique Lyonnais"],
  marseille: ["Marseille", "Olympique Marseille"],
  "club brugge": ["Club Brugge KV"],
  brugge: ["Club Brugge KV"],
  kopenhamn: ["FC Copenhagen"],
  kobenhavn: ["FC Copenhagen"],
  copenhagen: ["FC Copenhagen"],
  "bodo glimt": ["Bodo/Glimt"],
  aik: ["AIK Stockholm"],
  djurgarden: ["Djurgardens IF"],
  hammarby: ["Hammarby FF"],
  malmo: ["Malmo FF"],
  "malmo ff": ["Malmo FF"],
  "ifk goteborg": ["IFK Goteborg"],
  goteborg: ["IFK Goteborg"],
  hacken: ["BK Hacken"],
  elfsborg: ["IF Elfsborg"],
  mjallby: ["Mjallby AIF"],
  // KHL och andra kortnamn
  loko: ["Lokomotiv Yaroslavl"],
  traktor: ["Traktor Chelyabinsk"],
  ska: ["SKA St. Petersburg"],
  cska: ["CSKA Moscow"],
  // Landslag på svenska → api-sports engelska namn
  sverige: ["Sweden"],
  norge: ["Norway"],
  danmark: ["Denmark"],
  tyskland: ["Germany"],
  frankrike: ["France"],
  spanien: ["Spain"],
  italien: ["Italy"],
  nederlanderna: ["Netherlands"],
  holland: ["Netherlands"],
  belgien: ["Belgium"],
  schweiz: ["Switzerland"],
  osterrike: ["Austria"],
  polen: ["Poland"],
  tjeckien: ["Czech Republic", "Czechia"],
  slovakien: ["Slovakia"],
  kroatien: ["Croatia"],
  serbien: ["Serbia"],
  slovenien: ["Slovenia"],
  ungern: ["Hungary"],
  rumanien: ["Romania"],
  bulgarien: ["Bulgaria"],
  grekland: ["Greece"],
  turkiet: ["Turkey", "Türkiye"],
  ukraina: ["Ukraine"],
  ryssland: ["Russia"],
  lettland: ["Latvia"],
  litauen: ["Lithuania"],
  estland: ["Estonia"],
  skottland: ["Scotland"],
  irland: ["Republic of Ireland", "Ireland"],
  island: ["Iceland"],
  kanada: ["Canada"],
  kazakstan: ["Kazakhstan"],
  brasilien: ["Brazil"],
  mexiko: ["Mexico"],
  sydkorea: ["South Korea"],
  marocko: ["Morocco"],
};

/** Sporter som provas i tur och ordning när spelets sport är okänd ("Annat"). */
export const GUESS_SPORTS = ["football", "hockey", "basketball"] as const;

/** Klubbförkortningar som katalogen ibland har med och ibland inte. */
const CLUB_AFFIXES =
  /^(?:fc|afc|cf|sc|ac|if|ff|bk|ik|aif|sk)\s+|\s+(?:fc|afc|cf|sc|if|ff|bk|ik|aif|sk)$/i;

/**
 * Spelet hamnar ibland efter bortalaget i versaler: "Denmark ÖVER",
 * "Golden State Warriors STEPHEN CURRY ÖVER 28.5". Svansen av versalord tas
 * bort när den innehåller ett ord på minst fyra bokstäver eller en siffra, så
 * att korta klubbförkortningar (Malmö FF, AIK) och lag i versaler står kvar.
 */
export function stripTrailingMarket(name: string) {
  const words = name.trim().split(/\s+/);
  let cut = words.length;
  while (cut > 0 && isMarketWord(words[cut - 1])) cut--;
  const tail = words.slice(cut);
  const head = words.slice(0, cut).join(" ");
  if (!tail.length || !/\p{Ll}/u.test(head)) return name.trim();
  if (
    !tail.some((w) => /\d/.test(w) || w.replace(/[^\p{L}]/gu, "").length >= 4)
  ) {
    return name.trim();
  }
  return head;
}

function isMarketWord(word: string) {
  // Versaler, siffror och tecken som 28.5, +1, (OT) — inga gemener.
  return !/\p{Ll}/u.test(word) && /[\p{Lu}\d]/u.test(word);
}

/**
 * Namnen ett lag kan heta i lagkatalogen: som skrivet, via smeknamn och med
 * eller utan FC och liknande. Första träffen i katalogen vinner.
 */
export function teamNameCandidates(name: string) {
  const trimmed = stripTrailingMarket(name);
  const norm = normName(trimmed);
  const out = new Set<string>([trimmed]);
  for (const alias of TEAM_ALIASES[norm] ?? []) out.add(alias);
  const bare = norm.replace(CLUB_AFFIXES, "").trim();
  if (bare && bare !== norm) {
    for (const alias of TEAM_ALIASES[bare] ?? []) out.add(alias);
    out.add(trimmed.replace(CLUB_AFFIXES, "").trim());
  } else {
    out.add(`${trimmed} FC`);
    out.add(`FC ${trimmed}`);
  }
  return [...out];
}

/** Antal tecken som måste läggas till, tas bort eller bytas (Levenshtein). */
export function editDistance(a: string, b: string, max = 2) {
  if (Math.abs(a.length - b.length) > max) return Infinity;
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
export function sportFromLogo(url: string | null | undefined) {
  const media = url?.match(/media\.api-sports\.io\/([a-z-]+)\/leagues\//)?.[1];
  return media ? (SPORTS.find((s) => s.media === media)?.slug ?? null) : null;
}
