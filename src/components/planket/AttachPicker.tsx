"use client";

import { useEffect, useMemo, useState } from "react";
import { AttachNewBet } from "@/components/planket/AttachNewBet";
import { LeagueCrest } from "@/components/planket/Bits";
import { useT } from "@/components/TextsProvider";
import { formatPick } from "@/lib/picks";
import {
  listAttachableBets,
  listAttachableCoupons,
} from "@/lib/planket-actions";
import { planketKickoff, planketKr, planketOdds } from "@/lib/planket";
import type { AttachableBet, AttachableCoupon } from "@/lib/planket-server";
import type { Bookmaker, Sheet } from "@/lib/types";
import { cn } from "@/lib/utils";

export type Attachment =
  | { type: "bet"; bet: AttachableBet }
  | { type: "coupon"; coupon: AttachableCoupon };

type BetSource = "book" | "new";

/**
 * Bifoga-väljaren.
 *
 * Spel: antingen ett befintligt spel ur spelboken, eller ett nytt spel via
 * samma matchkaskad som när man lägger upp i boken. Ett spel som redan ligger
 * i ett levande inlägg markeras "Postad" och går inte att välja igen.
 *
 * Kommer spelet ur en privat spelbok får raden den gula noten: det spelet
 * blir synligt, resten av boken förblir privat.
 */
export function AttachPicker({
  mode,
  sheets = [],
  bookmakers = [],
  onPick,
  onClose,
}: {
  mode: "bet" | "coupon";
  sheets?: Sheet[];
  bookmakers?: Bookmaker[];
  onPick: (attachment: Attachment) => void;
  onClose: () => void;
}) {
  const t = useT();
  const [bets, setBets] = useState<AttachableBet[] | null>(null);
  const [coupons, setCoupons] = useState<AttachableCoupon[] | null>(null);
  const [query, setQuery] = useState("");
  const [betSource, setBetSource] = useState<BetSource>("book");

  useEffect(() => {
    let alive = true;
    if (mode === "bet") {
      void listAttachableBets().then((rows) => {
        if (alive) setBets(rows);
      });
    } else {
      void listAttachableCoupons().then((rows) => {
        if (alive) setCoupons(rows);
      });
    }
    return () => {
      alive = false;
    };
  }, [mode]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const needle = query.trim().toLowerCase();

  const visibleBets = useMemo(() => {
    if (!bets) return null;
    if (!needle) return bets;
    return bets.filter((bet) =>
      `${bet.match} ${formatPick(bet.pick)} ${bet.league ?? ""}`
        .toLowerCase()
        .includes(needle)
    );
  }, [bets, needle]);

  const visibleCoupons = useMemo(() => {
    if (!coupons) return null;
    if (!needle) return coupons;
    return coupons.filter((c) => c.title.toLowerCase().includes(needle));
  }, [coupons, needle]);

  const showBookList = mode === "coupon" || betSource === "book";
  const loading =
    showBookList &&
    (mode === "bet" ? visibleBets === null : visibleCoupons === null);
  const empty =
    showBookList &&
    (mode === "bet" ? visibleBets?.length === 0 : visibleCoupons?.length === 0);

  return (
    <div className="mt-3 overflow-hidden rounded-[11px] border border-line-strong bg-[#121217]">
      {mode === "bet" ? (
        <div className="flex items-center gap-2 border-b border-line px-2 py-2">
          <div className="flex gap-[3px] rounded-[9px] border border-line-soft bg-bg-soft p-[3px]">
            <SourceTab
              active={betSource === "book"}
              label={t("planket.picker.tabBook")}
              onClick={() => setBetSource("book")}
            />
            <SourceTab
              active={betSource === "new"}
              label={t("planket.picker.tabNew")}
              onClick={() => setBetSource("new")}
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("planket.picker.close")}
            className="ml-auto shrink-0 cursor-pointer rounded-[7px] border border-line-strong bg-[#2a2b33] px-2 py-1 text-[13px] leading-none text-[#8A94AB] hover:text-text"
          >
            ×
          </button>
        </div>
      ) : null}

      {showBookList ? (
        <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === "bet"
                ? t("planket.picker.searchBets")
                : t("planket.picker.searchCoupons")
            }
            className="min-w-0 flex-1 border-none bg-transparent text-[14px] text-text outline-none"
          />
          {mode === "coupon" ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={t("planket.picker.close")}
              className="shrink-0 cursor-pointer rounded-[7px] border border-line-strong bg-[#2a2b33] px-2 py-1 text-[13px] leading-none text-[#8A94AB] hover:text-text"
            >
              ×
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          betSource === "new" && mode === "bet"
            ? "overflow-visible"
            : "max-h-[280px] overflow-y-auto sb-scroll"
        )}
      >
        {mode === "bet" && betSource === "new" ? (
          <AttachNewBet
            sheets={sheets}
            bookmakers={bookmakers}
            onPick={(bet) => onPick({ type: "bet", bet })}
          />
        ) : loading ? (
          <div className="px-3 py-6 text-center text-[13.5px] text-[#5D6883]">
            {t("planket.picker.loading")}
          </div>
        ) : empty ? (
          <div className="px-3 py-6 text-center text-[13.5px] text-[#5D6883]">
            {mode === "bet" ? (
              <>
                {t("planket.picker.emptyBets")}{" "}
                <button
                  type="button"
                  onClick={() => setBetSource("new")}
                  className="cursor-pointer font-semibold text-cyan hover:underline"
                >
                  {t("planket.picker.createNew")}
                </button>
              </>
            ) : (
              t("planket.picker.emptyCoupons")
            )}
          </div>
        ) : mode === "bet" ? (
          visibleBets!.map((bet) => (
            <BetRow key={bet.id} bet={bet} onPick={onPick} />
          ))
        ) : (
          visibleCoupons!.map((coupon) => (
            <CouponRow key={coupon.id} coupon={coupon} onPick={onPick} />
          ))
        )}
      </div>
    </div>
  );
}

function SourceTab({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "cursor-pointer rounded-[7px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors",
        active ? "bg-panel-2 text-text" : "bg-transparent text-muted hover:text-text"
      )}
    >
      {label}
    </button>
  );
}

function BetRow({
  bet,
  onPick,
}: {
  bet: AttachableBet;
  onPick: (attachment: Attachment) => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      disabled={bet.posted}
      onClick={() => onPick({ type: "bet", bet })}
      className={cn(
        "block w-full border-b border-line-soft px-3 py-2.5 text-left last:border-b-0",
        bet.posted
          ? "cursor-not-allowed opacity-55"
          : "cursor-pointer hover:bg-hover"
      )}
    >
      <div className="flex items-center gap-2.5">
        <LeagueCrest
          logo={bet.league_logo}
          leagueId={bet.league_id}
          sport={bet.sport}
          name={bet.league}
          size={20}
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px]">{bet.match}</div>
          <div className="truncate text-[12px] text-[#5D6883]">
            {[
              bet.league,
              planketKickoff(bet.kickoff, t),
              formatPick(bet.pick),
              bet.sheet_name,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-mono-num text-[14px] font-semibold tabular-nums">
            {planketOdds(bet.odds)}
          </div>
          <div className="font-mono-num text-[11.5px] text-[#5D6883]">
            {planketKr(bet.stake, { t })}
          </div>
        </div>
        {bet.posted ? (
          <span className="shrink-0 rounded-[6px] border border-line-strong px-2 py-[3px] text-[11px] font-semibold text-[#8A94AB]">
            {t("planket.picker.posted")}
          </span>
        ) : null}
      </div>

      {bet.sheet_private && !bet.posted ? (
        <div className="mt-1.5 text-[11.5px] leading-[1.5] text-yellow">
          {t("planket.picker.privateNote")}
        </div>
      ) : null}
    </button>
  );
}

function CouponRow({
  coupon,
  onPick,
}: {
  coupon: AttachableCoupon;
  onPick: (attachment: Attachment) => void;
}) {
  const t = useT();
  return (
    <button
      type="button"
      disabled={coupon.posted}
      onClick={() => onPick({ type: "coupon", coupon })}
      className={cn(
        "flex w-full items-center gap-2.5 border-b border-line-soft px-3 py-2.5 text-left last:border-b-0",
        coupon.posted
          ? "cursor-not-allowed opacity-55"
          : "cursor-pointer hover:bg-hover"
      )}
    >
      <span className="shrink-0 font-display text-[11.5px] font-semibold uppercase tracking-[0.11em] text-yellow">
        {t("planket.coupon.label")}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px]">{coupon.title}</div>
        <div className="truncate text-[12px] text-[#5D6883]">
          {[
            t("planket.picker.couponLegs", { count: coupon.legs }),
            coupon.bookmaker_name,
            planketKr(coupon.stake, { t }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>
      <span className="shrink-0 font-mono-num text-[14px] font-semibold tabular-nums">
        {planketOdds(coupon.total_odds)}
      </span>
      {coupon.posted ? (
        <span className="shrink-0 rounded-[6px] border border-line-strong px-2 py-[3px] text-[11px] font-semibold text-[#8A94AB]">
          {t("planket.picker.posted")}
        </span>
      ) : null}
    </button>
  );
}
