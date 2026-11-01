import { Avatar } from "@/components/planket/Bits";
import { Panel } from "@/components/ui/Panel";
import {
  AboveRowLink,
  OwnerLink,
  ToplistRow,
} from "@/components/topplista/ToplistRow";
import { nettoColor } from "@/lib/utils";
import { profileHref, rankColor, type TopListEntry } from "@/lib/toplists";

/**
 * En av de mindre topplistorna. Samma färger, linjer och hover som den
 * stora listan: spelbokens namn vitt, spelarens namn och övrig text grå,
 * linjer i full bredd och hela raden klickbar.
 */
export function TopListCard({
  title,
  subtitle,
  entries,
  empty,
  rowAria,
}: {
  title: string;
  subtitle?: string;
  entries: TopListEntry[];
  empty: string;
  /** Skärmläsartext på radens länk. */
  rowAria: string;
}) {
  return (
    <Panel className="overflow-hidden">
      <div className="border-b border-line bg-bg-soft px-4 py-3">
        <div className="font-display text-[15px] font-semibold">{title}</div>
        {subtitle ? (
          <div className="text-[11.5px] text-muted">{subtitle}</div>
        ) : null}
      </div>

      {entries.length ? (
        <ol>
          {entries.map((entry, i) => {
            // Listor per spelare (flest spel, form, högsta odds) har spelaren
            // som rubrik — då är namnet en grå namnlänk som i stora listan.
            const ownerRow = entry.label === entry.owner && !entry.sublabel;
            return (
              <li key={entry.id} className="[&:last-child>*]:border-b-0">
                <ToplistRow
                  href={entry.href}
                  ariaLabel={rowAria}
                  className="flex items-center gap-2 border-b border-[#2a2b33] px-4 py-2.5 text-[13.5px]"
                >
                  <span
                    className={`w-5 shrink-0 text-right font-display text-[14px] font-semibold ${rankColor(i)}`}
                  >
                    {i + 1}
                  </span>
                  <AboveRowLink href={profileHref(entry.owner)} ariaLabel={entry.owner}>
                    <Avatar username={entry.owner} src={entry.ownerAvatar} size={24} />
                  </AboveRowLink>
                  <span className="min-w-0 flex-1">
                    {ownerRow ? (
                      <span className="block truncate">
                        <OwnerLink href={profileHref(entry.owner)}>{entry.label}</OwnerLink>
                      </span>
                    ) : (
                      <span className="block truncate font-semibold text-text">
                        {entry.label}
                      </span>
                    )}
                    {entry.sublabel ? (
                      <span className="block truncate text-[11.5px] text-muted">
                        {entry.sublabelHref ? (
                          <OwnerLink href={entry.sublabelHref}>{entry.sublabel}</OwnerLink>
                        ) : (
                          entry.sublabel
                        )}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={`shrink-0 font-mono-num text-[13px] font-semibold ${
                      entry.tone === "netto" ? nettoColor(entry.value) : "text-muted"
                    }`}
                  >
                    {entry.display}
                  </span>
                </ToplistRow>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="px-4 py-8 text-center text-[13px] text-muted">
          {empty}
        </div>
      )}
    </Panel>
  );
}
