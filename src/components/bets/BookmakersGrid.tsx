"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BookmakerCard } from "@/components/bets/BookmakerCard";
import { useT } from "@/components/TextsProvider";
import { BOOK_SORT_LABEL, type BookSortOption } from "@/lib/bookmakers";
import { saveBookmakerHero } from "@/lib/admin/bookmakers";
import type { Bookmaker } from "@/lib/types";
import { cn } from "@/lib/utils";

const SORT_OPTIONS: BookSortOption[] = ["Vårt betyg", "Högst bonus"];

export function BookmakersGrid({
  bookmakers,
  editorMode = false,
}: {
  bookmakers: Bookmaker[];
  editorMode?: boolean;
}) {
  const t = useT();
  const [seed, setSeed] = useState(bookmakers);
  const [items, setItems] = useState(bookmakers);
  // Ingen sortering från start: listan visas i den ordning redaktionen
  // satt (rank) tills besökaren själv väljer något.
  const [sortBy, setSortBy] = useState<BookSortOption | null>(null);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  // Ny lista från servern ersätter den lokala, utan en extra effect-rendering.
  if (seed !== bookmakers) {
    setSeed(bookmakers);
    setItems(bookmakers);
  }

  useEffect(() => {
    if (!sortOpen) return;
    function onDoc(e: MouseEvent) {
      if (!sortRef.current?.contains(e.target as Node)) setSortOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [sortOpen]);

  // Bara sorteringen till höger: Bonus, Snabba uttag och Med Swish är borta.
  const filtered = useMemo(() => {
    const list = items.slice().sort((a, b) => {
      if (sortBy === "Högst bonus") {
        return (b.bonus_value ?? 0) - (a.bonus_value ?? 0) || a.rank - b.rank;
      }
      if (sortBy === "Vårt betyg") {
        return (b.rating ?? 0) - (a.rating ?? 0) || a.rank - b.rank;
      }
      return a.rank - b.rank;
    });
    return list;
  }, [items, sortBy]);

  // Siffran på kortet är platsen i redaktionens ordning bland de bolag som
  // visas, inte det sparade rankvärdet (som kan ha luckor).
  const position = useMemo(() => {
    const byRank = items.slice().sort((a, b) => a.rank - b.rank);
    return new Map(byRank.map((b, i) => [b.id, i + 1]));
  }, [items]);

  if (!bookmakers.length) {
    return (
      <div className="rounded-[12px] border border-line bg-panel px-6 py-12 text-center text-muted">
        {t("spelbolag.list.emptyBefore")}{" "}
        <code className="font-mono-num text-cyan">npm run import:bookmakers</code>{" "}
        {t("spelbolag.list.emptyAfter")}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2.5">
        <div ref={sortRef} className="relative ml-auto">
          <button
            type="button"
            onClick={() => setSortOpen((v) => !v)}
            className="inline-flex items-center gap-2.5 rounded-full border border-[#2e2f37] bg-[#1e1e24] px-4 py-2.5 text-sm font-semibold text-[#E6EAF2]"
          >
            <span>
              {sortBy
                ? t("spelbolag.sort.active", { sort: t(BOOK_SORT_LABEL[sortBy]) })
                : t("spelbolag.sort.button")}
            </span>
            <span className="text-[11px] text-[#5D6883]">▾</span>
          </button>
          {sortOpen ? (
            <div className="absolute right-0 top-full z-20 mt-2 min-w-[190px] rounded-[11px] border border-[#3a3b44] bg-[#22222a] p-1.5 shadow-[0_18px_50px_rgba(0,0,0,.6)]">
              {SORT_OPTIONS.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => {
                    // Samma val igen = tillbaka till standardordningen.
                    setSortBy(o === sortBy ? null : o);
                    setSortOpen(false);
                  }}
                  className={cn(
                    "w-full rounded-[7px] border-0 px-2.5 py-[9px] text-left text-[13.5px]",
                    o === sortBy
                      ? "bg-[#2e2f37] text-[#E6EAF2]"
                      : "bg-transparent text-[#C3CBDB] hover:bg-[#2e2f37]"
                  )}
                >
                  {t(BOOK_SORT_LABEL[o])}
                  {o === sortBy ? (
                    <span className="float-right text-[#5D6883]" aria-hidden>
                      ✕
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>


      <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((b) => (
          <BookmakerCard
            key={b.id}
            data={{ ...b, rank: position.get(b.id) ?? b.rank }}
            compactOnMobile
            src="spelbolag"
            editorMode={editorMode}
            onHeroUploaded={(url, filename) => {
              setItems((prev) =>
                prev.map((row) =>
                  row.id === b.id
                    ? {
                        ...row,
                        hero_url: url,
                        hero_filename: filename,
                        hero_uploaded_at: new Date().toISOString(),
                      }
                    : row
                )
              );
              void saveBookmakerHero({
                id: b.id,
                hero_url: url,
                hero_filename: filename,
              });
            }}
          />
        ))}
      </div>
    </div>
  );
}
