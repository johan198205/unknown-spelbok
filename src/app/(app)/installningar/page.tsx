import Link from "next/link";
import { requireUser, getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/bets/SettingsForm";
import { DisplayPrefsForm } from "@/components/bets/DisplayPrefsForm";
import { PushToggle } from "@/components/PushToggle";
import { NotifySettleToggle } from "@/components/bets/NotifySettleToggle";
import { NotificationSettingsCard } from "@/components/notifications/NotificationSettingsCard";
import { Badge, Panel } from "@/components/ui/Panel";
import { SignOutButton } from "@/components/layout/SignOutButton";
import {
  ChangePasswordCard,
  DeleteAccountCard,
} from "@/components/settings/AccountSecurity";
import { formatAmount } from "@/lib/display";
import { getDisplayPrefs } from "@/lib/display-prefs";
import { getNotificationSettings } from "@/lib/notifications-server";
import { getT } from "@/lib/texts/server";
import { computeStats, formatRoi, initialOf, nettoColor } from "@/lib/utils";
import type { Bet, Sheet } from "@/lib/types";

export default async function InstallningarPage() {
  const user = await requireUser();
  const profile = await getProfile();
  if (!profile) return null;

  const prefs = await getDisplayPrefs();
  const notificationSettings = await getNotificationSettings();
  const t = await getT();
  const supabase = await createClient();
  const [{ data: sheets }, { data: betsData }] = await Promise.all([
    supabase
      .from("sheets")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("bets")
      .select("stake, payout, result, sheet_id")
      .eq("user_id", profile.id),
  ]);

  const sheetList = (sheets || []) as Sheet[];
  const bets = (betsData || []) as Bet[];
  const stats = computeStats(bets);

  return (
    <div className="animate-sbfade mx-auto max-w-[820px] space-y-5">
      {/* Mobile profile hero */}
      <div className="lg:hidden">
        <div className="flex flex-col items-center pt-2 text-center">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt=""
              className="h-16 w-16 rounded-full border border-line-strong object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-line-strong bg-panel-2 font-display text-2xl font-semibold">
              {initialOf(profile.username)}
            </div>
          )}
          <h1 className="mt-3 font-display text-[26px] font-semibold">
            {profile.username}
          </h1>
          {profile.bio?.trim() ? (
            <p className="mt-2 max-w-[36ch] text-[14px] leading-relaxed text-muted">
              {profile.bio.trim()}
            </p>
          ) : null}
          <Link
            href={`/profil/${encodeURIComponent(profile.username)}`}
            className="mt-2 text-[13px] font-semibold text-cyan no-underline hover:underline"
          >
            {t("installningar.hero.publicProfile")}
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          {[
            {
              label: t("installningar.hero.kpi.netto"),
              value: formatAmount(stats.netto, prefs),
              color: nettoColor(stats.netto),
            },
            {
              label: t("installningar.hero.kpi.roi"),
              value: formatRoi(stats.roi),
              color: nettoColor(stats.roi),
            },
            { label: t("installningar.hero.kpi.bets"), value: String(stats.bets), color: "text-text" },
            {
              label: t("installningar.hero.kpi.sheets"),
              value: String(sheetList.length),
              color: "text-text",
            },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-[12px] border border-line bg-panel px-3.5 py-3"
            >
              <div className="text-[10.5px] font-semibold uppercase tracking-[0.11em] text-muted">
                {k.label}
              </div>
              <div className={`mt-1 font-mono-num text-[17px] font-semibold ${k.color}`}>
                {k.value}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <h2 className="mb-2 font-display text-[17px] font-semibold uppercase tracking-[0.04em]">
            {t("installningar.hero.sheetsTitle")}
          </h2>
          <div className="space-y-2">
            {sheetList.map((s) => {
              const st = computeStats(bets.filter((b) => b.sheet_id === s.id));
              return (
                <Link
                  key={s.id}
                  href={`/spelbok?sheet=${s.id}`}
                  className="flex items-center gap-3 rounded-[12px] border border-line bg-panel px-3.5 py-3 text-text no-underline"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-semibold">{s.name}</span>
                      <Badge tone={s.is_public ? "win" : "muted"}>
                        {s.is_public
                          ? t("installningar.hero.sheetPublic")
                          : t("installningar.hero.sheetPrivate")}
                      </Badge>
                    </div>
                    <div className="text-[12px] text-muted">{t("installningar.hero.sheetBets", { count: st.bets })}
                    </div>
                  </div>
                  <span className={`font-mono-num font-semibold ${nettoColor(st.netto)}`}>
                    {formatAmount(st.netto, prefs)}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-[12px] border border-line bg-panel">
          <Link
            href="/installningar#username"
            className="flex items-center justify-between border-b border-line-soft px-4 py-3.5 text-text no-underline"
          >
            <span className="font-semibold">
              {t("installningar.hero.changeUsername")}
            </span>
            <span className="text-muted">›</span>
          </Link>
          <Link
            href="/spelbok"
            className="flex items-center justify-between border-b border-line-soft px-4 py-3.5 text-text no-underline"
          >
            <span className="font-semibold">
              {t("installningar.hero.manageSheets")}
            </span>
            <span className="text-muted">›</span>
          </Link>
          <div className="px-4 py-3">
            <SignOutButton />
          </div>
        </div>
      </div>

      {/* Desktop */}
      <div className="hidden lg:block">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[32px] font-semibold">
              {t("installningar.header.title")}
            </h1>
            <p className="text-muted">{t("installningar.header.subtitle")}</p>
          </div>
          <Link
            href={`/profil/${encodeURIComponent(profile.username)}`}
            className="text-[13.5px] font-semibold text-cyan no-underline hover:underline"
          >
            {t("installningar.header.publicProfile")}
          </Link>
        </div>
      </div>

      <div id="username">
        <Panel className="p-[18px]">
          <div className="mb-3 font-display text-lg font-semibold lg:hidden">
            {t("installningar.profile.title")}
          </div>
          <SettingsForm profile={profile} />
        </Panel>
      </div>

      <Panel className="p-[18px]">
        <h2 className="mb-1.5 font-display text-lg font-semibold">
          {t("installningar.display.title")}
        </h2>
        <p className="mb-4 text-[14px] text-muted">
          {t("installningar.display.body")}
        </p>
        <DisplayPrefsForm prefs={prefs} />
      </Panel>

      {/* Notispanelens fotknapp länkar hit. */}
      <div id="notiser" className="scroll-mt-24">
        <NotificationSettingsCard settings={notificationSettings} />
      </div>

      <Panel className="p-[18px]">
        {/*
          Egen rubrik: push till enheten är en tredje kanal vid sidan av
          "I appen" och "Mejl" i kortet ovanför, och två rutor som båda
          heter Notiser på samma sida går inte att skilja åt.
        */}
        <h2 className="mb-1.5 font-display text-lg font-semibold">
          {t("installningar.push.title")}
        </h2>
        <p className="mb-4 text-[14px] text-muted">
          {t("installningar.push.body")}
        </p>
        <PushToggle />
        <div className="mt-4 border-t border-line-soft pt-4">
          <NotifySettleToggle
            enabled={profile.notify_settle !== false}
            persisted={typeof profile.notify_settle === "boolean"}
          />
        </div>
      </Panel>

      {user.email ? (
        <div id="losenord" className="scroll-mt-24">
          <ChangePasswordCard
            email={user.email}
            hasPassword={(user.app_metadata?.providers as string[] | undefined)?.includes("email") ?? false}
          />
        </div>
      ) : null}

      <div id="avsluta" className="scroll-mt-24">
        <DeleteAccountCard />
      </div>
    </div>
  );
}
