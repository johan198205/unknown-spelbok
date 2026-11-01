"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Lock, LockOpen } from "lucide-react";
import { useT } from "@/components/TextsProvider";
import { cn } from "@/lib/utils";

/**
 * Hänglåset med sin förklaring. På desktop syns rutan när muspekaren är
 * över låset, på mobil när man trycker på det — ett tryck utanför stänger.
 * Rutan ritas i en portal med fast position så att den aldrig klipps av
 * kortets eller tabellens overflow, och hålls inom skärmen i sidled.
 */
function LockTip({
  value,
  size,
  className,
}: {
  value: boolean;
  size: "sm" | "md";
  className?: string;
}) {
  const t = useT();
  const title = value ? t("spelbok.lock.before") : t("spelbok.lock.after");
  const Icon = value ? Lock : LockOpen;
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(
    null
  );

  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    function place() {
      const rect = ref.current!.getBoundingClientRect();
      const width = Math.min(TIP_WIDTH, window.innerWidth - TIP_MARGIN * 2);
      const center = rect.left + rect.width / 2;
      const left = Math.min(
        Math.max(center - width / 2, TIP_MARGIN),
        window.innerWidth - width - TIP_MARGIN
      );
      // Ovanför låset om det finns plats, annars under.
      const above = rect.top > 90;
      setPos({ left, top: above ? rect.top - 8 : rect.bottom + 8, above });
    }
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={title}
        aria-expanded={open}
        // Kortet i mobilen går att svepa — trycket på låset ska inte starta svepet.
        onPointerDown={(e) => e.stopPropagation()}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setOpen(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setOpen(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen((v) => !v);
        }}
        className={cn(
          "inline-flex shrink-0 cursor-help items-center justify-center align-middle",
          value ? "text-win" : "text-yellow",
          className
        )}
      >
        <Icon className={size === "sm" ? "size-3.5" : "size-4"} strokeWidth={2.25} aria-hidden />
      </button>
      {open && pos
        ? createPortal(
            <div
              role="tooltip"
              style={{
                left: pos.left,
                top: pos.top,
                width: `min(${TIP_WIDTH}px, calc(100vw - ${TIP_MARGIN * 2}px))`,
              }}
              className={cn(
                "pointer-events-none fixed z-[120] rounded-[9px] border border-line-strong bg-panel-elevated px-3 py-2 text-left text-[12.5px] font-medium leading-snug text-text shadow-[0_8px_24px_rgba(0,0,0,0.5)]",
                pos.above && "-translate-y-full"
              )}
            >
              <span className="flex items-start gap-2">
                <Icon
                  className={cn("mt-px size-3.5 shrink-0", value ? "text-win" : "text-yellow")}
                  strokeWidth={2.25}
                  aria-hidden
                />
                {title}
              </span>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

const TIP_WIDTH = 260;
const TIP_MARGIN = 12;

/** Diskret ikon för spellistan (14–16px). null = ingen ikon. */
export function LoggedBeforeKickoffIcon({
  value,
  className,
}: {
  value: boolean | null | undefined;
  className?: string;
}) {
  if (value !== true && value !== false) return null;
  return <LockTip value={value} size="sm" className={className} />;
}

/**
 * Låsikonen i spelbokens Rättning-kolumn och kortvy. Samma hänglås som i
 * mobilen: grönt för låst spel, gult för olåst.
 *
 * Värdet kommer från serverns `logged_before_kickoff` (created_at < kickoff) —
 * komponenten räknar aldrig själv.
 */
export function SheetLockIcon({
  value,
  className,
}: {
  value: boolean | null | undefined;
  className?: string;
}) {
  if (value !== true && value !== false) return null;
  return <LockTip value={value} size="md" className={cn("mr-2", className)} />;
}

/** Textbadge för detaljvy / action sheet. */
export function LoggedBeforeKickoffBadge({
  value,
  className,
}: {
  value: boolean | null | undefined;
  className?: string;
}) {
  const t = useT();
  if (value === true) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[7px] border border-win/40 bg-win/10 px-2 py-1 text-[11px] font-semibold text-win",
          className
        )}
      >
        <Lock className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
        {t("spelbok.lock.badgeBefore")}
      </span>
    );
  }

  if (value === false) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[7px] border border-yellow/40 bg-yellow/10 px-2 py-1 text-[11px] font-semibold text-yellow",
          className
        )}
      >
        <LockOpen className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
        {t("spelbok.lock.badgeAfter")}
      </span>
    );
  }

  return null;
}
