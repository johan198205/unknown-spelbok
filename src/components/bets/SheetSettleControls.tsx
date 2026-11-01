"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { SheetLockIcon } from "@/components/bets/LoggedBeforeKickoff";
import { useT } from "@/components/TextsProvider";
import { createClient } from "@/lib/supabase/client";
import { track } from "@/lib/analytics";
import {
  saveSettleChoice,
  SETTLE_CHOICES,
  settleChoiceLabel,
  settleChoiceOf,
  settleChoiceOutcome,
  settleChoiceTone,
  type SettleChoice,
} from "@/lib/settle-choices";
import type { Bet } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Rättningen i spelbokens tabell och kort: Levande, Vinst, Förlust, Push
 * och Void — samma fem som i mobilen.
 *
 * Tabellen har en kompakt rundad knapp som visar spelets status och fäller
 * ut en meny. Kortvyn har fem knappar på en rad.
 */
export function SheetSettleControls({
  bet,
  canEdit,
  size = "table",
  /** Låsikonen hör hemma i tabellens Rättning-kolumn, inte i kortets huvudrad. */
  showLock = size === "table",
}: {
  bet: Bet;
  canEdit: boolean;
  size?: "table" | "card";
  showLock?: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const current = settleChoiceOf(bet);

  /*
    Rättningen skriver till databasen och laddar sedan om sidan. Fram tills
    dess sitter raden kvar på sitt gamla resultat, vilket ser ut som att
    klicket försvann — så man klickar igen, på en annan knapp, och skriver
    över sig själv. Valet markeras därför direkt och knapparna låses medan
    skrivningen pågår. Faller den, backar markeringen tillbaka.
  */
  const [picked, setPicked] = useState<SettleChoice | null>(null);
  const [saving, setSaving] = useState(false);
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    setPicked(null);
  }

  const shown = picked ?? current;

  async function setChoice(choice: SettleChoice) {
    if (saving || choice === shown) return;
    setPicked(choice);
    setSaving(true);
    const { error } = await saveSettleChoice(createClient(), bet.id, choice);
    setSaving(false);
    if (error) {
      setPicked(null);
      alert(error.message || t("spelbok.settle.failed"));
      return;
    }
    const outcome = settleChoiceOutcome(choice);
    if (outcome) track({ event: "settle_bet", outcome });
    router.refresh();
  }

  if (!canEdit) {
    const tone = settleChoiceTone(current);
    return (
      <span className="inline-flex items-center whitespace-nowrap">
        {showLock ? <SheetLockIcon value={bet.logged_before_kickoff} /> : null}
        <span
          className={cn(
            "inline-block rounded-full px-[11px] py-1.5 text-[12px] font-semibold",
            tone.bg,
            tone.fg
          )}
        >
          {t(settleChoiceLabel(current))}
        </span>
      </span>
    );
  }

  if (size === "table") {
    return (
      <span className="inline-flex items-center whitespace-nowrap">
        {showLock ? <SheetLockIcon value={bet.logged_before_kickoff} /> : null}
        <SettleDropdown
          value={shown}
          saving={saving}
          onPick={(c) => void setChoice(c)}
        />
      </span>
    );
  }

  return (
    <span
      role="group"
      aria-label={t("spelbok.settle.groupAria")}
      className="flex w-full min-w-0 gap-1"
    >
      {SETTLE_CHOICES.map(({ value, label }) => {
        const active = shown === value;
        const waiting = active && saving;
        const tone = settleChoiceTone(value);
        return (
          <button
            key={value}
            type="button"
            onClick={() => void setChoice(value)}
            disabled={saving && !active}
            aria-pressed={active}
            aria-busy={waiting || undefined}
            className={cn(
              "min-w-0 flex-1 cursor-pointer truncate rounded-[8px] border px-0.5 py-[9px] text-[11.5px] font-semibold transition disabled:cursor-wait",
              active
                ? `${tone.bg} ${tone.fg} ${tone.border}`
                : "border-line-strong bg-transparent text-[#5D6883] hover:border-line-hover hover:text-text",
              waiting && "animate-sbshimmer"
            )}
          >
            {t(label)}
          </button>
        );
      })}
    </span>
  );
}

/** Tabellens rättningsknapp: aktuell status med diskret färgad bakgrund, menyn med alla fem. */
function SettleDropdown({
  value,
  saving,
  onPick,
}: {
  value: SettleChoice;
  saving: boolean;
  onPick: (choice: SettleChoice) => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{
    right: number;
    top: number;
    above: boolean;
  } | null>(null);
  const tone = settleChoiceTone(value);

  // Tabellen klipper allt som sticker ut, så menyn ritas i en portal med fast
  // position under knappen — eller ovanför när raden ligger längst ner.
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const above = window.innerHeight - rect.bottom < MENU_HEIGHT + 12;
    setPos({
      right: window.innerWidth - rect.right,
      top: above ? rect.top - 6 : rect.bottom + 6,
      above,
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const target = e.target as Node;
      if (
        !ref.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    // Menyn sitter fast i fönstret — scrollar sidan stängs den hellre än att
    // den blir hängande.
    function onScroll(e: Event) {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={saving}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("spelbok.settle.groupAria")}
        className={cn(
          "inline-flex min-w-[96px] cursor-pointer items-center justify-between gap-1.5 rounded-full border py-[5px] pl-3 pr-2 text-[12.5px] font-semibold transition disabled:cursor-wait",
          tone.bg,
          tone.fg,
          tone.border,
          saving && "animate-sbshimmer"
        )}
      >
        {t(settleChoiceLabel(value))}
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 opacity-70 transition-transform",
            open && "rotate-180"
          )}
          strokeWidth={2.25}
          aria-hidden
        />
      </button>
      {open && pos
        ? createPortal(
            <span
              ref={menuRef}
              role="listbox"
              aria-label={t("spelbok.settle.groupAria")}
              style={{ right: pos.right, top: pos.top }}
              className={cn(
                "fixed z-[95] flex min-w-[150px] flex-col gap-0.5 rounded-[11px] border border-line-strong bg-panel-elevated p-1.5 text-left shadow-[var(--shadow-dropdown)]",
                pos.above && "-translate-y-full"
              )}
            >
              {SETTLE_CHOICES.map(({ value: choice, label }) => {
                const itemTone = settleChoiceTone(choice);
                const active = choice === value;
                return (
                  <button
                    key={choice}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setOpen(false);
                      onPick(choice);
                    }}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2.5 rounded-[7px] px-2.5 py-[7px] text-[13.5px] font-semibold transition-colors",
                      active
                        ? "bg-hover2 text-text"
                        : "text-text-soft hover:bg-hover2 hover:text-text"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-2 shrink-0 rounded-full bg-current",
                        itemTone.fg
                      )}
                    />
                    {t(label)}
                  </button>
                );
              })}
            </span>,
            document.body
          )
        : null}
    </>
  );
}

/** Ungefärlig höjd på menyn med fem val — avgör om den öppnas uppåt. */
const MENU_HEIGHT = 200;
