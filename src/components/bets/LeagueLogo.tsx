"use client";

import { useState } from "react";
import {
  leagueInitials,
  leagueLogoUrl,
  needsLightBackdrop,
} from "@/lib/logos";
import { cn } from "@/lib/utils";

type LeagueLogoProps = {
  src?: string | null;
  leagueId?: number | null;
  sport?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
};

/** Ligalogga med deterministisk tvåbokstavs-fallback (inte sportkod). */
export function LeagueLogo({
  src,
  leagueId,
  sport,
  name,
  size = 20,
  className,
}: LeagueLogoProps) {
  const resolved = leagueLogoUrl(src, leagueId, sport);
  // Kopplat till adressen: byts loggan blir ett tidigare fel ogiltigt.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc != null && failedSrc === resolved;
  const initials = leagueInitials(name);

  if (!resolved || failed) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full bg-[#26272e] font-semibold text-[#EDEFF7]",
          className
        )}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(7, Math.round(size * 0.38)),
        }}
        aria-hidden
      >
        {initials}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={cn(
        "shrink-0 object-contain",
        // SHL-loggan är svart på genomskinlig botten och syns inte annars.
        needsLightBackdrop(resolved) && "rounded-[4px] bg-white/90 p-[2px]",
        className
      )}
      style={{ width: size, height: size }}
      onError={() => setFailedSrc(resolved)}
    />
  );
}
