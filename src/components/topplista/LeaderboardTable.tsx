import { Avatar } from "@/components/planket/Bits";
import { EmptyState, Panel } from "@/components/ui/Panel";
import {
  AboveRowLink,
  OwnerLink,
  ToplistRow,
} from "@/components/topplista/ToplistRow";
import { profileHref, rankColor } from "@/lib/toplists";
import { getT } from "@/lib/texts/server";
import {
  formatMoney,
  formatRoiOrDash,
  MIN_ROI_BETS,
  nettoColor,
} from "@/lib/utils";

export type LeaderboardRow = {
  id: string;
  name: string;
  owner: string;
  ownerAvatar: string | null;
  userId?: string;
  href: string | null;
  /** Avgjorda spel. */
  bets: number;
  hitrate: number;
  roi: number;
  netto: number;
};

/** Placering, spreadsheet, spel, vinstprocent, ROI och netto. */
const COLUMNS = "grid-cols-[40px_1fr_70px_110px_100px_110px]";

/**
 * Den stora topplistan. Samma tabell på /topplista och startsidan: all
 * statistik i egna kolumner på desktop, kort med netto i mobil.
 */
export async function LeaderboardTable({
  rows,
  selfUserId,
}: {
  rows: LeaderboardRow[];
  /** Inloggad användare — egen rad markeras i mobil. */
  selfUserId?: string | null;
}) {
  const t = await getT();
  const rowAria = t("topplista.table.rowAria");

  return (
    <>
      <Panel className="hidden overflow-hidden lg:block">
        <div
          className={`grid ${COLUMNS} gap-3 border-b border-line bg-bg-soft px-5 py-3 text-[10.5px] font-semibold uppercase tracking-[0.11em] text-muted`}
        >
          <span>{t("topplista.table.rank")}</span>
          <span>{t("topplista.table.sheet")}</span>
          <span className="text-right">{t("topplista.table.bets")}</span>
          <span className="text-right">{t("topplista.table.hitrate")}</span>
          <span className="text-right">{t("topplista.table.roi")}</span>
          <span className="text-right">{t("topplista.table.netto")}</span>
        </div>
        {rows.length ? (
          rows.map((row, i) => (
            <ToplistRow
              key={row.id}
              href={row.href}
              ariaLabel={rowAria}
              className={`grid ${COLUMNS} items-center gap-3 border-b border-[#2a2b33] px-5 py-3 last:border-b-0`}
            >
              <span className={`font-display text-lg font-semibold ${rankColor(i)}`}>
                {i + 1}
              </span>
              <div className="flex min-w-0 items-center gap-3">
                <AboveRowLink href={profileHref(row.owner)} ariaLabel={row.owner}>
                  <Avatar username={row.owner} src={row.ownerAvatar} size={30} />
                </AboveRowLink>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{row.name}</div>
                  <div className="truncate text-[12.5px] text-muted">
                    <OwnerLink href={profileHref(row.owner)}>{row.owner}</OwnerLink>
                  </div>
                </div>
              </div>
              <span className="text-right font-mono-num text-muted">{row.bets}</span>
              <span className="text-right font-mono-num text-muted">
                {row.bets > 0 ? `${row.hitrate.toFixed(0)}%` : "—"}
              </span>
              <span
                className={`text-right font-display text-[19px] font-semibold ${
                  row.bets >= MIN_ROI_BETS ? nettoColor(row.roi) : "text-faint"
                }`}
              >
                {formatRoiOrDash(row.roi, row.bets)}
              </span>
              <span
                className={`text-right font-mono-num font-semibold ${nettoColor(row.netto)}`}
              >
                {formatMoney(row.netto)}
              </span>
            </ToplistRow>
          ))
        ) : (
          <EmptyState>{t("topplista.table.empty")}</EmptyState>
        )}
      </Panel>

      <div className="space-y-2 lg:hidden">
        {rows.length ? (
          rows.map((row, i) => {
            const isSelf = !!selfUserId && row.userId === selfUserId;
            return (
              <ToplistRow
                key={row.id}
                href={row.href}
                ariaLabel={rowAria}
                className={`flex items-center gap-3 rounded-[12px] border px-3 py-3 ${
                  isSelf ? "border-win/40 bg-win/10" : "border-line bg-panel"
                }`}
              >
                <span className={`font-display w-6 text-lg font-semibold ${rankColor(i)}`}>
                  {i + 1}
                </span>
                <AboveRowLink href={profileHref(row.owner)} ariaLabel={row.owner}>
                  <Avatar username={row.owner} src={row.ownerAvatar} size={36} />
                </AboveRowLink>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{row.name}</div>
                  <div className="truncate text-[12px] text-muted">
                    <OwnerLink href={profileHref(row.owner)}>{row.owner}</OwnerLink>
                    {isSelf ? ` · ${t("topplista.mobile.you")}` : ""}
                  </div>
                </div>
                <span
                  className={`font-mono-num text-sm font-semibold ${nettoColor(row.netto)}`}
                >
                  {formatMoney(row.netto)}
                </span>
              </ToplistRow>
            );
          })
        ) : (
          <EmptyState>{t("topplista.mobile.empty")}</EmptyState>
        )}
      </div>
    </>
  );
}
