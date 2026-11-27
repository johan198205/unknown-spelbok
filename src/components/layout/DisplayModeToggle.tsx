"use client";

import { useRef, useTransition } from "react";
import {
  useDisplayPrefs,
  useSetDisplayMode,
} from "@/components/DisplayPrefsProvider";
import { useT } from "@/components/TextsProvider";
import { useToast } from "@/components/ui/Toast";
import { setDisplayMode } from "@/lib/display-actions";
import { type DisplayMode } from "@/lib/display";
import { cn } from "@/lib/utils";

/**
 * Växlar mellan pengar och units för hela kontot. Syns bara inloggad.
 *
 * Belopp som går via useAmount/FormattedAmount byter direkt via kontext.
 * Sparningen går i bakgrunden — ingen full router.refresh().
 */
export function DisplayModeToggle({
  className,
  variant = "compact",
}: {
  className?: string;
  /** "menu": stora knappar i hamburgermenyn, aktivt val i grönt. */
  variant?: "compact" | "menu";
}) {
  const t = useT();
  const prefs = useDisplayPrefs();
  const setModeLocal = useSetDisplayMode();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const requestId = useRef(0);

  function select(next: DisplayMode) {
    if (next === prefs.mode) return;
    const prev = prefs.mode;
    const id = ++requestId.current;
    setModeLocal(next);
    startTransition(async () => {
      const res = await setDisplayMode(next);
      if (id !== requestId.current) return;
      if (!res.ok) {
        setModeLocal(prev);
        toast(t("header.displayMode.error", { error: res.error }));
      }
    });
  }

  const options: Array<{ value: DisplayMode; label: string; title: string }> = [
    {
      value: "money",
      label: prefs.currency,
      title: t("header.displayMode.moneyTitle", { currency: prefs.currency }),
    },
    {
      value: "units",
      label: t("header.displayMode.units"),
      title: t("header.displayMode.unitsTitle"),
    },
  ];

  return (
    <div
      role="group"
      aria-label={t("header.displayMode.groupLabel")}
      className={cn(
        "flex items-center gap-0.5 rounded-[var(--radius-btn-sm)] border border-line bg-panel-2 p-0.5",
        variant === "compact" && "h-9",
        variant === "menu" && "p-1",
        pending && "opacity-70",
        className,
      )}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          title={opt.title}
          aria-pressed={prefs.mode === opt.value}
          onClick={() => select(opt.value)}
          className={cn(
            "font-semibold transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-line-hover",
            variant === "menu"
              ? "flex-1 rounded-[7px] py-2.5 text-[14px]"
              : "h-full min-w-[48px] rounded-[6px] px-2.5 text-[12.5px]",
            prefs.mode === opt.value
              ? variant === "menu"
                ? "bg-cta text-cta-ink"
                : "bg-[var(--win-fill)] text-win shadow-[inset_0_0_0_1px_var(--win-border)]"
              : "text-muted hover:text-text",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
