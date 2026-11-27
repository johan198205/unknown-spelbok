"use client";

import { useT } from "@/components/TextsProvider";
import {
  settleChoiceLabel,
  settleChoiceTone,
  type SettleChoice,
} from "@/lib/settle-choices";
import { cn } from "@/lib/utils";

/**
 * Spelets status som liten ruta: Levande, Vinst, Förlust, Push eller Void.
 * Samma utseende och färger i spelbokens läsläge och på Planket.
 */
export function SettleStatusBadge({
  choice,
  className,
}: {
  choice: SettleChoice;
  className?: string;
}) {
  const t = useT();
  const tone = settleChoiceTone(choice);
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded-full px-[11px] py-1.5 text-[12px] font-semibold",
        tone.bg,
        tone.fg,
        className
      )}
    >
      {t(settleChoiceLabel(choice))}
    </span>
  );
}
