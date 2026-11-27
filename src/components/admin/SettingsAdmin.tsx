"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  saveNotifySettings,
  saveSiteSettings,
  saveTrackingSettings,
  type NotifyChannel,
  type NotifySettings,
} from "@/lib/admin/settings";
import { Switch } from "@/components/ui/Switch";
import {
  generatePreviewCode,
  normalizePreviewCode,
  PREVIEW_PARAM,
  type PreviewAccess,
} from "@/lib/coming-soon";
import type { SiteSettings } from "@/lib/site-settings";
import {
  GTM_ID_PATTERN,
  normalizeGtmId,
  type TrackingSettings,
} from "@/lib/tracking-settings";
import { cn } from "@/lib/utils";

function SaveBar({
  dirty,
  pending,
  saved,
  error,
  onSave,
}: {
  dirty: boolean;
  pending: boolean;
  saved: boolean;
  error: string | null;
  onSave: () => void;
}) {
  return (
    <div className="sticky bottom-4 flex items-center justify-end gap-3">
      {error ? (
        <span className="rounded-[9px] border border-loss/40 bg-loss/10 px-3 py-2 text-[13px] text-loss-text">
          {error}
        </span>
      ) : null}
      {saved && !dirty ? (
        <span className="font-mono-num text-[12.5px] text-win">Sparat ✓</span>
      ) : null}
      <button
        type="button"
        disabled={pending || !dirty}
        onClick={onSave}
        className="cursor-pointer rounded-[11px] bg-cta px-[26px] py-[13px] text-[15px] font-bold text-cta-ink shadow-[0_10px_28px_rgba(0,0,0,.45)] transition disabled:cursor-not-allowed disabled:opacity-45"
      >
        {pending ? "Sparar…" : "Spara inställningar"}
      </button>
    </div>
  );
}

export function GeneralSettingsForm({
  site,
  preview,
}: {
  site: SiteSettings;
  preview: PreviewAccess;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<SiteSettings>(site);
  const [code, setCode] = useState(preview.code);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalizedCode = normalizePreviewCode(code);
  const dirty =
    JSON.stringify(draft) !== JSON.stringify(site) ||
    normalizedCode !== preview.code;
  const previewPath = `/?${PREVIEW_PARAM}=${encodeURIComponent(normalizedCode)}`;

  const editCode = (next: string) => {
    setSaved(false);
    setCopied(false);
    setCode(next);
  };

  const patch = (next: Partial<SiteSettings>) => {
    setSaved(false);
    setDraft((d) => ({ ...d, ...next }));
  };

  return (
    <>
      <div className="rounded-[14px] border border-line bg-panel p-5">
        <div className="mb-4 font-display text-[17px] font-semibold uppercase tracking-[0.05em]">
          Allmänt
        </div>

        <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[10.5px] uppercase tracking-[0.12em] text-dim">
              Sajtnamn
            </span>
            <input
              value={draft.name}
              onChange={(e) => patch({ name: e.target.value })}
              className="w-full rounded-[9px] border border-line bg-bg px-3 py-[11px] text-[14px] outline-none focus:border-line-hover"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[10.5px] uppercase tracking-[0.12em] text-dim">
              Standardvaluta
            </span>
            <input
              value={draft.currency}
              onChange={(e) =>
                patch({ currency: e.target.value.toUpperCase().slice(0, 6) })
              }
              className="font-mono-num w-full rounded-[9px] border border-line bg-bg px-3 py-[11px] text-[14px] outline-none focus:border-line-hover"
            />
          </label>
        </div>

        <div className="flex items-center gap-3.5 border-t border-line-soft py-3.5">
          <div className="min-w-0 flex-1">
            <div className="text-[14.5px] font-semibold">Öppen registrering</div>
            <div className="text-[12.5px] text-muted">
              {draft.registrations_open
                ? "Nya konton kan skapas på /registrera."
                : "Registreringen är stängd — formuläret byts mot ett meddelande."}
            </div>
          </div>
          <Switch
            checked={draft.registrations_open}
            label="Öppen registrering"
            onChange={(next) => patch({ registrations_open: next })}
          />
        </div>

        <div className="flex items-center gap-3.5 border-t border-line-soft py-3.5">
          <div className="min-w-0 flex-1">
            <div className="text-[14.5px] font-semibold">Underhållsläge</div>
            <div
              className={cn(
                "text-[12.5px]",
                draft.maintenance ? "text-yellow" : "text-muted"
              )}
            >
              {draft.maintenance
                ? "Alla utom admins möts av underhållssidan."
                : "Appen är öppen för alla inloggade."}
            </div>
          </div>
          <Switch
            checked={draft.maintenance}
            label="Underhållsläge"
            onChange={(next) => patch({ maintenance: next })}
          />
        </div>

        {draft.maintenance ? (
          <div className="mt-2 flex items-start gap-2.5 rounded-[11px] border border-yellow/40 bg-yellow/10 px-3.5 py-3 text-[13px] text-yellow">
            <span aria-hidden>⚠</span>
            <span>
              Underhållsläget stänger av appen för alla utom admins. Du kommer
              själv åt /admin, övriga ser underhållssidan.
            </span>
          </div>
        ) : null}

        <div className="flex items-center gap-3.5 border-t border-line-soft py-3.5">
          <div className="min-w-0 flex-1">
            <div className="text-[14.5px] font-semibold">Kommer snart</div>
            <div
              className={cn(
                "text-[12.5px]",
                draft.coming_soon ? "text-yellow" : "text-muted"
              )}
            >
              {draft.coming_soon
                ? "Sajten är inte släppt. Besökare ser kommer snart-sidan."
                : "Sajten är släppt och syns för alla."}
            </div>
          </div>
          <Switch
            checked={draft.coming_soon}
            label="Kommer snart"
            onChange={(next) => patch({ coming_soon: next })}
          />
        </div>

        {draft.coming_soon ? (
          <div className="mt-1 rounded-[11px] border border-line-soft bg-bg p-3.5">
            <div className="mb-1 text-[13.5px] font-semibold">
              Förhandsvisningskod
            </div>
            <div className="mb-3 text-[12.5px] text-muted">
              Admins kommer alltid förbi. Andra som ska testa sajten skriver
              in koden på kommer snart-sidan eller öppnar länken nedan. Byt
              kod för att stänga ute alla som fått den gamla. Tom kod = bara
              admins.
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                value={code}
                onChange={(e) => editCode(e.target.value)}
                placeholder="Ingen kod"
                aria-label="Förhandsvisningskod"
                spellCheck={false}
                autoComplete="off"
                className="font-mono-num min-w-[180px] flex-1 rounded-[9px] border border-line bg-panel px-3 py-[10px] text-[14px] outline-none focus:border-line-hover"
              />
              <button
                type="button"
                onClick={() => editCode(generatePreviewCode())}
                className="cursor-pointer rounded-[9px] border border-line px-3.5 py-[10px] text-[13px] font-semibold hover:border-line-hover"
              >
                Ny kod
              </button>
            </div>
            {normalizedCode ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
                <span className="text-muted">Länk:</span>
                <code className="font-mono-num break-all text-text-soft">
                  {previewPath}
                </code>
                <button
                  type="button"
                  disabled={normalizedCode !== preview.code}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        window.location.origin + previewPath
                      );
                      setCopied(true);
                    } catch {
                      setCopied(false);
                    }
                  }}
                  className="cursor-pointer rounded-[7px] border border-line px-2.5 py-1 text-[12px] font-semibold hover:border-line-hover disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {copied ? "Kopierad ✓" : "Kopiera länk"}
                </button>
                {normalizedCode !== preview.code ? (
                  <span className="text-dim">Spara först</span>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <SaveBar
        dirty={dirty}
        pending={pending}
        saved={saved}
        error={error}
        onSave={() => {
          setError(null);
          startTransition(async () => {
            try {
              await saveSiteSettings(draft, { code: normalizedCode });
              setSaved(true);
              router.refresh();
            } catch (e) {
              setError(
                e instanceof Error ? e.message : "Kunde inte spara inställningarna"
              );
            }
          });
        }}
      />
    </>
  );
}

export function TrackingSettingsForm({
  tracking,
}: {
  tracking: TrackingSettings;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(tracking.gtm_container_id);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<string | null>(null);

  const normalized = normalizeGtmId(draft);
  const dirty = normalized !== tracking.gtm_container_id;
  const formatOk = !normalized || GTM_ID_PATTERN.test(normalized);

  return (
    <>
      <div className="rounded-[14px] border border-line bg-panel p-5">
        <div className="mb-1.5 font-display text-[17px] font-semibold uppercase tracking-[0.05em]">
          Spårning
        </div>
        <div className="mb-4 text-[13px] text-muted">
          GTM laddas på alla sidor och tar emot händelser via dataLayer.
          Adminstatistiken läser Supabase direkt och påverkas inte av om GTM
          blockeras.
        </div>

        <label className="block max-w-[360px]">
          <span className="mb-1.5 block text-[10.5px] uppercase tracking-[0.12em] text-dim">
            GTM Container-ID
          </span>
          <input
            value={draft}
            onChange={(e) => {
              setSaved(false);
              setInvalid(null);
              setDraft(e.target.value);
            }}
            placeholder="GTM-XXXXXXX"
            spellCheck={false}
            autoComplete="off"
            aria-invalid={!formatOk || !!invalid}
            className={cn(
              "font-mono-num w-full rounded-[9px] border bg-bg px-3 py-[11px] text-[14px] uppercase outline-none",
              formatOk && !invalid
                ? "border-line focus:border-line-hover"
                : "border-loss/50 focus:border-loss"
            )}
          />
        </label>

        {!formatOk || invalid ? (
          <p className="mt-2 text-[13px] font-medium text-loss">
            {invalid ?? "Ogiltigt GTM-id. Formatet är GTM-XXXXXXX."}
          </p>
        ) : (
          <p className="mt-2 text-[12.5px] text-dim">
            Lämna tomt för att inaktivera GTM.
          </p>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-3 rounded-[11px] border border-line-soft bg-bg-soft px-3.5 py-3">
          <span
            className={cn(
              "size-[9px] shrink-0 rounded-full",
              tracking.gtm_container_id ? "bg-win" : "bg-muted"
            )}
          />
          <span className="text-[13px] text-muted">
            {tracking.gtm_container_id
              ? `GTM laddas med ${tracking.gtm_container_id}`
              : "GTM är avstängt"}
          </span>
        </div>
      </div>

      <SaveBar
        dirty={dirty && formatOk}
        pending={pending}
        saved={saved}
        error={error}
        onSave={() => {
          setError(null);
          setInvalid(null);
          if (!formatOk) {
            setInvalid("Ogiltigt GTM-id. Formatet är GTM-XXXXXXX.");
            return;
          }
          startTransition(async () => {
            try {
              await saveTrackingSettings({ gtm_container_id: normalized });
              setSaved(true);
              router.refresh();
            } catch (e) {
              setError(
                e instanceof Error ? e.message : "Kunde inte spara spårningen"
              );
            }
          });
        }}
      />
    </>
  );
}

const NOTIFY_LABELS: { key: keyof NotifySettings; label: string }[] = [
  { key: "new_user", label: "Ny användare registrerar sig" },
  { key: "manual_settle", label: "Spel kräver manuell sättling" },
  { key: "api_quota", label: "API-kvoten närmar sig taket" },
  { key: "competition_entry", label: "Ny anmälan till tävling" },
];

const CHANNELS: { key: NotifyChannel; label: string }[] = [
  { key: "email", label: "Mejl" },
  { key: "none", label: "Ingen" },
];

export function NotifySettingsForm({ notify }: { notify: NotifySettings }) {
  const router = useRouter();
  const [draft, setDraft] = useState<NotifySettings>(notify);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(notify);

  return (
    <>
      <div className="rounded-[14px] border border-line bg-panel p-5">
        <div className="mb-4 font-display text-[17px] font-semibold uppercase tracking-[0.05em]">
          Notiser
        </div>
        {NOTIFY_LABELS.map((row) => (
          <div
            key={row.key}
            className="flex flex-wrap items-center gap-3.5 border-t border-line-soft py-3.5"
          >
            <span className="min-w-0 flex-1 text-[14.5px] text-text-soft">
              {row.label}
            </span>
            <div className="flex gap-[3px] rounded-[9px] border border-line-soft bg-bg p-[3px]">
              {CHANNELS.map((channel) => {
                const on = draft[row.key] === channel.key;
                return (
                  <button
                    key={channel.key}
                    type="button"
                    onClick={() => {
                      setSaved(false);
                      setDraft((d) => ({ ...d, [row.key]: channel.key }));
                    }}
                    className={cn(
                      "cursor-pointer rounded-[7px] px-3.5 py-[7px] text-[12.5px] font-semibold transition-colors",
                      on
                        ? "bg-panel-2 text-text"
                        : "bg-transparent text-muted hover:text-text"
                    )}
                  >
                    {channel.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <p className="mt-3.5 text-[12.5px] text-dim">
          Mejlen skickas till adminkontonas e-postadresser när respektive
          händelse inträffar.
        </p>
      </div>

      <SaveBar
        dirty={dirty}
        pending={pending}
        saved={saved}
        error={error}
        onSave={() => {
          setError(null);
          startTransition(async () => {
            try {
              await saveNotifySettings(draft);
              setSaved(true);
              router.refresh();
            } catch (e) {
              setError(
                e instanceof Error ? e.message : "Kunde inte spara notiserna"
              );
            }
          });
        }}
      />
    </>
  );
}
