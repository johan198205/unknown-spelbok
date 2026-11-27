import { HandFist, Trophy, Volleyball } from "lucide-react";
import { SPORTS, type SportSlug } from "@/lib/sports";

/**
 * Monokroma linjeikoner per sport i samma stil som huvudmenyns ikoner
 * (lucide: 24×24, rundade linjeändar). Lucide saknar de flesta sporterna,
 * så de ritas här; färgen ärvs via currentColor.
 */
const PATHS: Partial<Record<SportSlug, React.ReactNode>> = {
  football: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m12 7 4.5 3.3-1.7 5.2H9.2l-1.7-5.2z" />
      <path d="M12 7V2M16.5 10.3l4.8-1.6M14.8 15.5l3 4.1M9.2 15.5l-3 4.1M7.5 10.3 2.7 8.7" />
    </>
  ),
  hockey: (
    <>
      <path d="m5 2 7.3 14.2A3 3 0 0 0 15 18h6" />
      <rect x="3" y="18.5" width="6" height="2.5" rx="1.25" />
    </>
  ),
  basketball: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2v20M2 12h20" />
      <path d="M4.9 4.9c2.8 2.8 2.8 11.4 0 14.2M19.1 4.9c-2.8 2.8-2.8 11.4 0 14.2" />
    </>
  ),
  "american-football": (
    <>
      <path d="M3.5 20.5C3 13 5 8 8.5 5.5S17 3 20.5 3.5C21 11 19 16 15.5 18.5S7 21 3.5 20.5Z" />
      <path d="m9 15 6-6M9.75 12.75l1.5 1.5M11.25 11.25l1.5 1.5M12.75 9.75l1.5 1.5" />
    </>
  ),
  baseball: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M5.5 4.8c2.3 2 2.3 12.4 0 14.4M18.5 4.8c-2.3 2-2.3 12.4 0 14.4" />
    </>
  ),
  handball: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2.5 9.5c4.5 2 14.5 2 19 0M12 2c-3 4-3 16 0 20" />
    </>
  ),
  rugby: (
    <>
      <ellipse cx="12" cy="12" rx="10" ry="6.5" />
      <path d="M7 8.5c2 2 2 5 0 7M17 8.5c-2 2-2 5 0 7" />
    </>
  ),
  afl: (
    <>
      <ellipse cx="12" cy="12" rx="10" ry="6.5" />
      <path d="M9 12h6M10.5 10.5v3M13.5 10.5v3" />
    </>
  ),
};

const SLUG_BY_LABEL = new Map(SPORTS.map((s) => [s.label, s.slug]));

/** Ikonen för en sport, utifrån etiketten i bets.sport (t.ex. "Fotboll"). */
export function SportIcon({
  sport,
  className = "size-6",
  strokeWidth = 1.8,
}: {
  sport: string | null | undefined;
  className?: string;
  strokeWidth?: number;
}) {
  const slug = sport ? SLUG_BY_LABEL.get(sport) : undefined;
  const props = { "aria-hidden": true, strokeWidth, className };

  if (slug === "volleyball") return <Volleyball {...props} />;
  if (slug === "mma") return <HandFist {...props} />;
  const paths = slug ? PATHS[slug] : undefined;
  if (!paths) return <Trophy {...props} />;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {paths}
    </svg>
  );
}
