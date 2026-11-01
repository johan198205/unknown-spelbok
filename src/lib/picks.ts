import { SPORT_LABELS } from "@/lib/sports";
import { createT, type TextKey, type TFunction } from "@/lib/texts";

/**
 * Sporterna i spelformuläret: alla API-sporter (sports.ts) plus Tennis,
 * som saknas hos API-Sports och bara kan läggas in manuellt.
 */
export const SPORTS: readonly string[] = [...SPORT_LABELS, "Tennis"];

export type Sport = string;

/** Liga → sport. Statisk lista tills API levererar ligor. */
export const LEAGUES: Record<string, Sport> = {
  "Premier League": "Fotboll",
  Allsvenskan: "Fotboll",
  "Champions League": "Fotboll",
  SHL: "Ishockey",
  ATP: "Tennis",
};

/**
 * `label` är gruppens standardnamn och nyckel i PICK_GROUP_LABEL_KEYS —
 * visa den med pickGroupLabel(). Alternativen sparas ordagrant som spelval
 * i databasen och är därför inte redigerbara texter.
 */
export type PickGroup = { label: string; options: string[] };

/**
 * De 21 snabbvalen. Samma lista för alla sporter och i alla formulär
 * (desktop, mobil, Planket) — ändra bara här, så slår det igenom överallt.
 * Allt annat skrivs in som eget spel.
 */
export const PICK_GROUPS: PickGroup[] = [
  { label: "Matchresultat", options: ["1", "X", "2"] },
  {
    label: "Mål – totalen",
    options: [
      "Över 2.5 mål",
      "Under 2.5 mål",
      "Över 3.5 mål",
      "Under 3.5 mål",
      "Över 4.5 mål",
      "Under 4.5 mål",
      "Över 5.5 mål",
      "Under 5.5 mål",
    ],
  },
  {
    label: "Båda lagen",
    options: [
      "Båda lagen gör mål: Ja",
      "Båda lagen gör mål: Nej",
      "Båda lagen gör minst 2 mål: Ja",
      "Båda lagen gör minst 2 mål: Nej",
    ],
  },
  {
    label: "Halvlekar",
    options: ["Mål i båda halvlekarna: Ja", "Mål i båda halvlekarna: Nej"],
  },
  { label: "Hörnor", options: ["Över 9.5 hörnor", "Under 9.5 hörnor"] },
  { label: "Kort", options: ["Över 4.5 kort", "Under 4.5 kort"] },
];

const PICK_GROUP_LABEL_KEYS: Record<string, TextKey> = {
  Matchresultat: "terms.pickGroup.matchResult",
  "Mål – totalen": "terms.pickGroup.goalsTotal",
  "Båda lagen": "terms.pickGroup.bothTeams",
  Halvlekar: "terms.pickGroup.halves",
  Hörnor: "terms.pickGroup.corners",
  Kort: "terms.pickGroup.cards",
};

/** Visningsnamnet för en snabbvalsgrupp (PickGroup.label). */
export function pickGroupLabel(label: string, t?: TFunction): string {
  const key = PICK_GROUP_LABEL_KEYS[label];
  return key ? (t ?? createT({}))(key) : label;
}

const SPORT_NAME_KEYS: Record<string, TextKey> = {
  Fotboll: "terms.sport.football",
  Ishockey: "terms.sport.hockey",
  Basket: "terms.sport.basketball",
  "Amerikansk fotboll": "terms.sport.americanFootball",
  Baseboll: "terms.sport.baseball",
  Handboll: "terms.sport.handball",
  Rugby: "terms.sport.rugby",
  Volleyboll: "terms.sport.volleyball",
  AFL: "terms.sport.afl",
  MMA: "terms.sport.mma",
  Tennis: "terms.sport.tennis",
};

/**
 * Visningsnamnet för en sport. bets.sport och fixtures.sport lagras med
 * den svenska etiketten (sports.ts) — värdet är data, namnet som visas är
 * en text. Okända värden visas som de är.
 */
export function sportName(sport: string, t?: TFunction): string {
  const key = SPORT_NAME_KEYS[sport];
  return key ? (t ?? createT({}))(key) : sport;
}

/** Platt lista för snabbval (mobil m.m.) */
export const PICKS: string[] = PICK_GROUPS.flatMap((g) => g.options);

/**
 * Visningsform för ett spelval. Äldre spel ligger sparade som "1 (hemma)" i
 * databasen — 1X2 säger sig självt, så parentesen bort i alla vyer.
 */
export function formatPick(pick: string | null | undefined): string {
  return (pick ?? "").replace(/^([12X])\s*\((?:hemma|borta|oavgjort)\)$/i, "$1");
}

/**
 * Förklaring bredvid korta spelval ("2" → "AIK vinner"). Tom sträng = visa
 * ingen förklaringsrad (valet är redan självförklarande).
 *
 * Lagnamn kommer från matchens hemma-/bortalag, inte från pick-strängen.
 */
export function pickHint(
  pick: string | null | undefined,
  home: string,
  away: string,
  t?: TFunction
): string {
  const tr = t ?? createT({});
  const p = formatPick(pick).trim();
  const map: Record<string, string> = {
    "1": tr("terms.pickHint.homeWins", { home }),
    "2": tr("terms.pickHint.awayWins", { away }),
    X: tr("terms.pickHint.draw"),
    "1X": tr("terms.pickHint.homeOrDraw", { home }),
    X2: tr("terms.pickHint.awayOrDraw", { away }),
    "12": tr("terms.pickHint.noDraw"),
    "Hemma DNB": tr("terms.pickHint.homeDnb", { home }),
    "Borta DNB": tr("terms.pickHint.awayDnb", { away }),
  };
  if (map[p]) return map[p];

  const tot = p.match(/^([ÖöUu])\s?([\d.,]+)(.*)$/);
  if (tot) {
    const rest = tot[3].trim();
    // "Ö9.5 hörnor" m.m. är redan begripliga — ingen extra rad.
    if (rest && !/^mål\b/i.test(rest)) return "";
    const over = tot[1].toLowerCase() === "ö";
    const num = tot[2].replace(/,/g, ".");
    const unit = rest || tr("terms.pickHint.goalsUnit");
    return over
      ? tr("terms.pickHint.over", { line: num, unit })
      : tr("terms.pickHint.under", { line: num, unit });
  }

  return "";
}

export const STAKE_PRESETS = [50, 100, 250, 500];

export function leaguesForSport(sport: string): string[] {
  return Object.entries(LEAGUES)
    .filter(([, s]) => s === sport)
    .map(([league]) => league);
}
