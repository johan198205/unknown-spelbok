import type { Bet, BetResult } from "@/lib/types";
import { betLeagueLogo, leagueInitials } from "@/lib/logos";
import {
  betCategory,
  betCategoryLabel,
  distinctCategories,
} from "@/lib/bet-category";
import { createT, type TextKey, type TFunction } from "@/lib/texts";
import { formatSv } from "@/lib/utils";

export { distinctCategories };

export type SheetSportFilter = "all" | "football" | "hockey";
export type SheetResultFilter = "all" | BetResult;
/**
 * Spelbokens period. Samma väljare styr både grafen och tabellen — grafen
 * har ingen egen periodrad längre.
 */
export type SheetPeriodFilter = "30d" | "3m" | "ytd" | "all";
/** Dashboardens graf har fortfarande en egen period med 1 år. */
export type ChartPeriodFilter = "30d" | "3m" | "1y" | "all";
export type SheetViewMode = "table" | "cards";
/** Matchcellens täthet — slim borttaget (feedback); typen behålls för props. */
export type SheetDensity = "result";

/** Standardtexterna, för etiketterna nedan och när inget t skickas in. */
const DEFAULT_T = createT({});

/**
 * Alternativen bär textnyckeln i `key`; `label` är standardtexten för
 * anropare som inte har ett t. Visa `t(option.key)` där det går.
 */
type FilterOption<T> = { value: T; key: TextKey; label: string };

function option<T>(value: T, key: TextKey): FilterOption<T> {
  return { value, key, label: DEFAULT_T(key) };
}

/** Alternativen med etiketterna från t (admins överskrivningar). */
export function translateOptions<T>(
  options: ReadonlyArray<FilterOption<T>>,
  t: TFunction
): Array<FilterOption<T>> {
  return options.map((o) => ({ ...o, label: t(o.key) }));
}

export const SPORT_FILTER_OPTIONS: Array<FilterOption<SheetSportFilter>> = [
  option("all", "terms.sportFilter.all"),
  option("football", "terms.sportFilter.football"),
  option("hockey", "terms.sportFilter.hockey"),
];

export const RESULT_FILTER_OPTIONS: Array<FilterOption<SheetResultFilter>> = [
  option("all", "terms.resultFilter.all"),
  option("open", "terms.resultFilter.open"),
  option("win", "terms.resultFilter.win"),
  option("loss", "terms.resultFilter.loss"),
  option("void", "terms.resultFilter.void"),
  option("halfwin", "terms.resultFilter.halfwin"),
  option("halfloss", "terms.resultFilter.halfloss"),
];

export const PERIOD_FILTER_OPTIONS: Array<FilterOption<SheetPeriodFilter>> = [
  option("30d", "terms.period.30d"),
  option("3m", "terms.period.3m"),
  option("ytd", "terms.period.ytd"),
  option("all", "terms.period.all"),
];

export const CHART_PERIOD_OPTIONS: Array<FilterOption<ChartPeriodFilter>> = [
  option("30d", "terms.period.30d"),
  option("3m", "terms.period.3m"),
  option("1y", "terms.period.1y"),
  option("all", "terms.period.all"),
];

/** Slimmad-läge borttaget — behåll tom lista så filterbaren kan dölja kontrollen. */
export const DENSITY_OPTIONS: Array<FilterOption<SheetDensity>> = [
  option("result", "terms.density.result"),
];

export const VIEW_OPTIONS: Array<FilterOption<SheetViewMode>> = [
  option("table", "terms.view.table"),
  option("cards", "terms.view.cards"),
];

export interface SheetFilterState {
  sport: SheetSportFilter;
  league: string; // "" = alla
  category: string; // "" = alla kategorier
  bookmaker: string; // bookmaker_id, "" = alla spelbolag
  result: SheetResultFilter;
  period: SheetPeriodFilter;
  view: SheetViewMode;
  density: SheetDensity;
}

export const DEFAULT_SHEET_FILTERS: SheetFilterState = {
  sport: "all",
  league: "",
  category: "",
  bookmaker: "",
  result: "all",
  period: "all",
  view: "table",
  density: "result",
};

/** De fem fälten i filterpanelen — perioden och vyerna räknas inte som filter. */
const PANEL_KEYS = [
  "sport",
  "league",
  "category",
  "bookmaker",
  "result",
] as const;

function isHockeySport(sport: string | null | undefined) {
  return (sport || "").toLowerCase().includes("hockey");
}

function isFootballSport(sport: string | null | undefined) {
  const s = (sport || "").toLowerCase();
  return s.includes("fotboll") || s.includes("football") || s === "soccer";
}

export function periodCutoff(
  period: SheetPeriodFilter | ChartPeriodFilter,
  now = new Date()
): number | null {
  if (period === "all") return null;
  if (period === "30d") return now.getTime() - 30 * 86400000;
  if (period === "3m") return now.getTime() - 92 * 86400000;
  if (period === "1y") return now.getTime() - 365 * 86400000;
  if (period === "ytd") return new Date(now.getFullYear(), 0, 1).getTime();
  return null;
}

export function periodLabel(
  period: SheetPeriodFilter,
  t: TFunction = DEFAULT_T
): string {
  const key = PERIOD_FILTER_OPTIONS.find((o) => o.value === period)?.key;
  return t(key ?? "terms.period.all");
}

export function matchesSportFilter(
  bet: Bet,
  sport: SheetSportFilter
): boolean {
  if (sport === "all") return true;
  const s = bet.sport || bet.fixtures?.sport || "";
  if (sport === "hockey") return isHockeySport(s);
  if (sport === "football") {
    if (!s) return true; // saknad sport → ofta fotboll
    return isFootballSport(s) || !isHockeySport(s);
  }
  return true;
}

export function filterSheetBets(
  bets: Bet[],
  filters: Pick<
    SheetFilterState,
    "sport" | "league" | "category" | "bookmaker" | "result" | "period"
  >,
  now = new Date()
): Bet[] {
  const cut = periodCutoff(filters.period, now);
  return bets.filter((bet) => {
    if (!matchesSportFilter(bet, filters.sport)) return false;
    if (filters.league && (bet.league || "") !== filters.league) return false;
    if (filters.category && betCategory(bet.pick) !== filters.category) {
      return false;
    }
    if (filters.bookmaker && (bet.bookmaker_id || "") !== filters.bookmaker) {
      return false;
    }
    if (filters.result !== "all" && bet.result !== filters.result) return false;
    if (cut != null && +new Date(bet.placed_at) < cut) return false;
    return true;
  });
}

export type SheetSortKey =
  | "date"
  | "league"
  | "match"
  | "pick"
  | "bookmaker"
  | "stake"
  | "odds"
  | "result"
  | "netto";

export type SheetSortDir = "asc" | "desc";

export const DEFAULT_SHEET_SORT: {
  key: SheetSortKey;
  dir: SheetSortDir;
} = { key: "date", dir: "desc" };

/** Rättningarna i den ordning kolumnsorteringen ska ge. */
const RESULT_ORDER: BetResult[] = [
  "win",
  "halfwin",
  "void",
  "halfloss",
  "loss",
  "open",
];

function sortValue(bet: Bet, key: SheetSortKey): number | string {
  switch (key) {
    case "date":
      return +new Date(
        bet.fixtures?.kickoff || bet.placed_at
      );
    case "league":
      return (bet.league || "").toLowerCase();
    case "match":
      return bet.match.toLowerCase();
    case "pick":
      return (bet.pick || "").toLowerCase();
    case "bookmaker":
      return (bet.bookmakers?.name || "").toLowerCase();
    case "stake":
      return Number(bet.stake);
    case "odds":
      return Number(bet.odds);
    case "result":
      return RESULT_ORDER.indexOf(bet.result);
    case "netto":
      return bet.result === "open" ? 0 : Number(bet.payout) - Number(bet.stake);
  }
}

export function sortSheetBets(
  bets: Bet[],
  key: SheetSortKey,
  dir: SheetSortDir
): Bet[] {
  const factor = dir === "asc" ? 1 : -1;
  return [...bets].sort((a, b) => {
    const av = sortValue(a, key);
    const bv = sortValue(b, key);
    if (typeof av === "string" || typeof bv === "string") {
      return String(av).localeCompare(String(bv), "sv") * factor;
    }
    return (av - bv) * factor;
  });
}

export interface LeagueOption {
  name: string;
  logo: string | null;
  leagueId: number | null;
  sport: string | null;
  initials: string;
}

export function distinctLeagues(bets: Bet[]): LeagueOption[] {
  const map = new Map<string, LeagueOption>();
  for (const bet of bets) {
    const name = (bet.league || "").trim();
    if (!name) continue;
    const existing = map.get(name);
    const logo = betLeagueLogo(bet);
    const leagueId = bet.league_id ?? bet.fixtures?.league_id ?? null;
    const sport = bet.sport ?? bet.fixtures?.sport ?? null;
    if (!existing) {
      map.set(name, {
        name,
        logo,
        leagueId,
        sport,
        initials: leagueInitials(name),
      });
    } else {
      if (!existing.logo && logo) existing.logo = logo;
      if (existing.leagueId == null && leagueId != null) {
        existing.leagueId = leagueId;
      }
      if (!existing.sport && sport) existing.sport = sport;
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "sv"));
}

export interface BookmakerOption {
  id: string;
  name: string;
  count: number;
}

export function distinctBookmakers(
  bets: Bet[],
  t: TFunction = DEFAULT_T
): BookmakerOption[] {
  const map = new Map<string, BookmakerOption>();
  for (const bet of bets) {
    const id = bet.bookmaker_id;
    if (!id) continue;
    const existing = map.get(id);
    if (existing) existing.count += 1;
    else {
      map.set(id, {
        id,
        name: bet.bookmakers?.name || t("terms.filter.unknownBookmaker"),
        count: 1,
      });
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "sv"));
}

export type ActiveFilterChip = {
  key: (typeof PANEL_KEYS)[number];
  label: string;
};

/** Antal aktiva filter — perioden räknas inte, den syns redan i pill-raden. */
export function activeFilterCount(filters: SheetFilterState): number {
  return PANEL_KEYS.filter(
    (key) => filters[key] !== DEFAULT_SHEET_FILTERS[key]
  ).length;
}

export function clearPanelFilters(
  filters: SheetFilterState
): SheetFilterState {
  return {
    ...filters,
    sport: DEFAULT_SHEET_FILTERS.sport,
    league: DEFAULT_SHEET_FILTERS.league,
    category: DEFAULT_SHEET_FILTERS.category,
    bookmaker: DEFAULT_SHEET_FILTERS.bookmaker,
    result: DEFAULT_SHEET_FILTERS.result,
  };
}

/** Aktiva filter som borttagbara chips, i panelens ordning. */
export function activeFilterChips(
  filters: SheetFilterState,
  bookmakers: BookmakerOption[],
  t: TFunction = DEFAULT_T
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  if (filters.sport !== "all") {
    const key = SPORT_FILTER_OPTIONS.find((o) => o.value === filters.sport)?.key;
    chips.push({
      key: "sport",
      label: key ? t(key) : filters.sport,
    });
  }
  if (filters.league) chips.push({ key: "league", label: filters.league });
  if (filters.category) {
    chips.push({
      key: "category",
      label: betCategoryLabel(filters.category, t),
    });
  }
  if (filters.bookmaker) {
    chips.push({
      key: "bookmaker",
      label:
        bookmakers.find((b) => b.id === filters.bookmaker)?.name ||
        t("terms.filter.bookmakerFallback"),
    });
  }
  if (filters.result !== "all") {
    const key = RESULT_FILTER_OPTIONS.find(
      (o) => o.value === filters.result
    )?.key;
    chips.push({
      key: "result",
      label: key ? t(key) : filters.result,
    });
  }
  return chips;
}

export function parseSheetFilters(
  params: URLSearchParams
): SheetFilterState {
  const sportRaw = params.get("sport") || "all";
  const sport: SheetSportFilter =
    sportRaw === "football" || sportRaw === "hockey" ? sportRaw : "all";

  const resultRaw = params.get("result") || "all";
  const validResults: SheetResultFilter[] = [
    "all",
    "open",
    "win",
    "loss",
    "void",
    "halfwin",
    "halfloss",
  ];
  const result = validResults.includes(resultRaw as SheetResultFilter)
    ? (resultRaw as SheetResultFilter)
    : "all";

  const periodRaw = params.get("period") || "all";
  const validPeriods: SheetPeriodFilter[] = ["30d", "3m", "ytd", "all"];
  const period = validPeriods.includes(periodRaw as SheetPeriodFilter)
    ? (periodRaw as SheetPeriodFilter)
    : "all";

  const viewRaw = params.get("view") || "table";
  const view: SheetViewMode = viewRaw === "cards" ? "cards" : "table";

  const densityRaw = params.get("dens") || "result";
  // Gamla länkar med dens=slim faller tillbaka till result.
  const density: SheetDensity = "result";
  void densityRaw;

  return {
    sport,
    league: params.get("league") || "",
    category: (params.get("cat") || "").trim(),
    bookmaker: params.get("book") || "",
    result,
    period,
    view,
    density,
  };
}

export function sheetFiltersToParams(
  filters: SheetFilterState,
  base?: URLSearchParams
): URLSearchParams {
  const next = new URLSearchParams(base?.toString());
  const setOrDelete = (key: string, value: string, empty: string) => {
    if (!value || value === empty) next.delete(key);
    else next.set(key, value);
  };

  setOrDelete("sport", filters.sport, "all");
  setOrDelete("league", filters.league, "");
  setOrDelete("cat", filters.category, "");
  setOrDelete("book", filters.bookmaker, "");
  setOrDelete("result", filters.result, "all");
  setOrDelete("period", filters.period, "all");
  setOrDelete("view", filters.view, "table");
  setOrDelete("dens", filters.density, "result");
  // Spelformsfiltret är borta ur filterraden — städa bort gamla länkar.
  next.delete("pick");
  next.delete("chart");
  return next;
}

export function compactAxisValue(value: number): string {
  if (Math.abs(value) >= 1000) {
    const k = value / 1000;
    const rounded = Math.abs(k) >= 10 ? Math.round(k) : Math.round(k * 10) / 10;
    return `${formatSv(rounded)}k`;
  }
  return Math.round(value).toLocaleString("sv-SE");
}

const AXIS_DATE = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Stockholm",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/**
 * Datumetiketter för grafernas x-axel i svensk tid: "5 okt". Året skrivs ut
 * på första etiketten och där året byts — men bara när axeln spänner över
 * ett årsskifte, annars blir etiketterna för breda på mobil.
 */
export function axisDateLabels(timestamps: number[]): string[] {
  const parts = timestamps.map((ts) => {
    const p = AXIS_DATE.formatToParts(ts);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      p.find((x) => x.type === type)?.value ?? "";
    return {
      day: get("day"),
      month: get("month").replace(/\.$/, ""),
      year: get("year"),
    };
  });
  const multiYear = new Set(parts.map((p) => p.year)).size > 1;
  return parts.map((p, i) => {
    const label = `${p.day} ${p.month}`;
    const showYear = multiYear && (i === 0 || parts[i - 1].year !== p.year);
    return showYear ? `${label} ${p.year}` : label;
  });
}
