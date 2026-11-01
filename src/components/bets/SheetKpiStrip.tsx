"use client";

import { useAmount } from "@/components/DisplayPrefsProvider";
import { useT } from "@/components/TextsProvider";
import type { BetStats } from "@/lib/types";
import {
  MIN_ROI_BETS,
  cn,
  formatNumber,
  formatPercent,
  formatRoiOrDash,
  nettoColor,
} from "@/lib/utils";

/**
 * Nyckeltalen som ETT sammanhängande fält i stället för sju lösa kort.
 *
 * Siffrorna räknas på det filtrerade urvalet — fältet ska följa filterraden,
 * annars läser man ROI för hela spelboken bredvid en tabell som visar maj.
 */
export function SheetKpiStrip({
  stats,
  betCount,
}: {
  stats: BetStats;
  betCount: number;
}) {
  const t = useT();
  const amount = useAmount();

  const cells: Array<{
    label: string;
    value: string;
    basis: number;
    big?: boolean;
    color?: string;
  }> = [
    {
      label: t("spelbok.kpi.netto"),
      value: amount(stats.netto),
      basis: 200,
      big: true,
      color: nettoColor(stats.netto),
    },
    {
      label: t("spelbok.kpi.roi"),
      value: formatRoiOrDash(stats.roi, stats.bets),
      basis: 126,
      color:
        stats.bets >= MIN_ROI_BETS ? nettoColor(stats.roi) : "text-faint",
    },
    { label: t("spelbok.kpi.hitrate"), value: formatPercent(stats.hitrate), basis: 126 },
    { label: t("spelbok.kpi.bets"), value: String(betCount), basis: 96 },
    {
      label: t("spelbok.kpi.turnover"),
      value: amount(stats.stake, { sign: false }),
      basis: 158,
    },
    { label: t("spelbok.kpi.avgOdds"), value: formatNumber(stats.avgOdds, 2), basis: 126 },
    {
      label: t("spelbok.kpi.avgStake"),
      value: amount(Math.round(stats.avgStake), { sign: false }),
      basis: 148,
    },
  ];

  /*
    Mobil: ett rutnät med två kolumner där varje nyckeltal har sin egen ruta.
    Linjerna är 1px glipor mot linjefärgen bakom, så de alltid går hela vägen
    och möts exakt. Sju tal → det sista (Snittinsats) tar hela sista raden.
    Från md: en rad som bryts vid behov, med lodräta streck mellan talen.
  */
  return (
    <section className="overflow-hidden rounded-[14px] border border-line bg-panel">
      <div className="grid grid-cols-2 gap-px bg-line-soft md:flex md:flex-wrap md:gap-0 md:bg-transparent">
        {cells.map((cell, i) => (
          <div
            key={cell.label}
            style={{ flexBasis: cell.basis }}
            className={cn(
              "grow bg-panel px-4 py-3.5 md:bg-transparent md:px-[18px] md:py-[17px]",
              i === cells.length - 1 && "col-span-2",
              i > 0 && "md:border-l md:border-line-soft"
            )}
          >
            <div className="mb-1.5 text-[10.5px] uppercase tracking-[0.13em] text-muted md:text-[11px]">
              {cell.label}
            </div>
            <div
              className={cn(
                "whitespace-nowrap font-mono-num font-semibold leading-none",
                cell.big ? "text-[26px] md:text-[32px]" : "text-[19px] md:text-[24px]",
                cell.color || "text-text"
              )}
            >
              {cell.value}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
