import Image from "next/image";
import { Emblem } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Badge, Panel } from "@/components/ui/Panel";
import { HeroVideo } from "@/components/landing/HeroVideo";
import { LeaderboardTable } from "@/components/topplista/LeaderboardTable";
import { fetchLandingPage } from "@/lib/landing-content.server";
import { fetchSiteSettings } from "@/lib/site-settings";
import { compareByQualifiedRoi } from "@/lib/toplists";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/texts/server";
import { computeStats } from "@/lib/utils";
import type { Bet } from "@/lib/types";
import type { Metadata } from "next";

function LandingImage({
  src,
  alt,
  fill,
  priority,
  sizes,
  width,
  height,
  className,
}: {
  src: string;
  alt: string;
  fill?: boolean;
  priority?: boolean;
  sizes?: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const remote = /^https?:\/\//i.test(src);
  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      priority={priority}
      sizes={sizes}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      className={className}
      unoptimized={remote}
    />
  );
}

const isVideo = (src: string) => /\.(mp4|webm)(\?.*)?$/i.test(src);

/** Förhandsbilden ligger bredvid videon: hero.mp4 → hero-poster.jpg. */
const videoPoster = (src: string) =>
  src.replace(/\.(mp4|webm)(\?.*)?$/i, "-poster.jpg");

export async function generateMetadata(): Promise<Metadata> {
  const landing = await fetchLandingPage();
  return {
    title: landing.seoTitle || undefined,
    description: landing.seoDescription || undefined,
  };
}

export default async function LandingPage() {
  const supabase = await createClient();
  const site = await fetchSiteSettings(supabase);
  const landing = await fetchLandingPage();
  const t = await getT();

  const [{ data: publicSheets }, { data: competitions }] = await Promise.all([
    supabase
      .from("sheets")
      .select(
        "id, name, slug, user_id, profiles(username, avatar_url), bets(stake, payout, result, odds)"
      )
      .eq("is_public", true)
      .limit(20),
    supabase
      .from("competitions")
      .select("*, competition_entries(count)")
      .eq("active", true)
      .order("starts_at", { ascending: false })
      .limit(1),
  ]);

  const board = (publicSheets || [])
    .map((sheet) => {
      const bets = (sheet.bets || []) as Bet[];
      const stats = computeStats(bets);
      const owner =
        (sheet.profiles as unknown as { username: string } | null)?.username ||
        t("landing.leaderboard.unknownOwner");
      const slug = (sheet.slug as string | null) ?? null;
      return {
        id: sheet.id,
        name: sheet.name,
        owner,
        ownerAvatar:
          (sheet.profiles as unknown as { avatar_url: string | null } | null)
            ?.avatar_url ?? null,
        userId: sheet.user_id as string,
        href: slug ? `/s/${slug}` : null,
        ...stats,
      };
    })
    .sort(compareByQualifiedRoi)
    .slice(0, 5);

  const comp = site.competitions_enabled ? competitions?.[0] : undefined;

  return (
    <div className="animate-sbfade">
      <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-7 pb-6 pt-16 md:grid-cols-[0.95fr_1.15fr] md:gap-6 lg:gap-10">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-[12px] uppercase tracking-[0.08em] text-muted">
            <span className="h-[7px] w-[7px] rounded-full bg-cyan animate-sbpulse" />
            {landing.hero.badge}
          </div>
          <h1 className="font-display mb-4 whitespace-pre-line text-[42px] font-bold leading-[1.02] tracking-[-0.01em] md:text-[58px]">
            {landing.title}
          </h1>
          <p className="mb-7 max-w-[520px] text-lg leading-relaxed text-muted">
            {landing.hero.body}
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={landing.hero.primaryCta.href} size="lg">
              {landing.hero.primaryCta.label}
            </ButtonLink>
            <ButtonLink
              href={landing.hero.secondaryCta.href}
              variant="secondary"
              size="lg"
            >
              {landing.hero.secondaryCta.label}
            </ButtonLink>
          </div>
        </div>

        <div className="relative md:-mr-4 lg:-mr-8 xl:-mr-12">
          {isVideo(landing.hero.image) ? (
            // Videon har sajtens bakgrundsfärg i kanterna, så den behöver ingen skugga.
            <HeroVideo
              src={landing.hero.image}
              poster={videoPoster(landing.hero.image)}
              label={landing.hero.imageAlt}
              className="mx-auto block h-auto w-full max-w-[640px] md:max-w-none md:scale-[1.08] md:origin-center lg:scale-[1.14]"
            />
          ) : (
            <LandingImage
              src={landing.hero.image}
              alt={landing.hero.imageAlt}
              width={979}
              height={624}
              priority
              sizes="(min-width: 768px) 640px, 100vw"
              className="mx-auto w-full max-w-[640px] object-contain drop-shadow-[0_28px_50px_rgba(0,0,0,.35)] md:max-w-none md:scale-[1.08] md:origin-center lg:scale-[1.14]"
            />
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-7 pt-16">
        <h2 className="font-display mb-1.5 text-[34px] font-semibold">
          {landing.howItWorks.title}
        </h2>
        <p className="mb-7 max-w-[560px] text-muted">
          {landing.howItWorks.body}
        </p>
        <div className="grid gap-[18px] md:grid-cols-3">
          {landing.howItWorks.steps.map((s) => (
            <Panel key={s.no} className="overflow-hidden">
              <div className="relative h-[150px] border-b border-line-soft bg-bg-soft">
                <LandingImage
                  src={s.img}
                  alt={s.alt}
                  fill
                  sizes="(min-width: 768px) 380px, 100vw"
                  className="object-cover object-top"
                />
              </div>
              <div className="p-[18px]">
                <div className="font-display mb-1.5 text-[13px] tracking-[0.14em] text-win">
                  {s.no}
                </div>
                <div className="font-display mb-1.5 text-xl font-semibold">
                  {s.title}
                </div>
                <div className="text-[14.5px] leading-relaxed text-muted">
                  {s.body}
                </div>
              </div>
            </Panel>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-5 pt-16 sm:px-7">
        {/* Samma tabell som på /topplista, begränsad till topp 5. */}
        <h2 className="font-display mb-1.5 text-[34px] font-semibold">
          {landing.leaderboard.title}
        </h2>
        <p className="mb-6 max-w-[560px] text-muted">{landing.leaderboard.body}</p>
        <LeaderboardTable rows={board} />
        <div className="mt-4 flex justify-center">
          <ButtonLink href={landing.leaderboard.ctaHref} variant="secondary">
            {landing.leaderboard.ctaLabel}
          </ButtonLink>
        </div>

        {site.competitions_enabled ? (
          <Panel className="mt-6 p-[18px]">
            <div className="mb-2 flex items-start justify-between gap-2">
              <div className="font-display text-[19px] font-semibold">
                {comp?.name || t("landing.competition.none")}
              </div>
              {comp ? <Badge tone="cyan">{t("landing.competition.live")}</Badge> : null}
            </div>
            <div className="mb-3 text-sm leading-relaxed text-muted">
              {comp?.description || t("landing.competition.noneBody")}
            </div>
            {comp ? (
              <div className="font-mono-num text-[12.5px] text-faint">
                {new Date(comp.starts_at).toLocaleDateString("sv-SE")} –{" "}
                {new Date(comp.ends_at).toLocaleDateString("sv-SE")}
              </div>
            ) : null}
          </Panel>
        ) : null}
      </section>

      <section className="mx-auto max-w-[1180px] px-7 py-16">
        <Panel className="relative flex flex-col items-start justify-between gap-6 overflow-hidden p-8 md:flex-row md:items-center">
          {/* Emblemet som vattenstämpel — beskuret i panelens högerkant. */}
          <Emblem className="pointer-events-none absolute -bottom-10 -right-12 h-[220px] w-auto text-white opacity-[0.06] md:right-40" />
          <div className="relative">
            <h2 className="font-display mb-2 text-[32px] font-semibold">
              {landing.cta.title}
            </h2>
            <p className="max-w-[520px] text-muted">{landing.cta.body}</p>
          </div>
          <ButtonLink href={landing.cta.buttonHref} size="lg" className="relative">
            {landing.cta.buttonLabel}
          </ButtonLink>
        </Panel>
      </section>
    </div>
  );
}
