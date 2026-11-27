import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { PreviewCodeForm } from "@/components/coming-soon/PreviewCodeForm";
import { createClient } from "@/lib/supabase/server";
import { fetchSiteSettings } from "@/lib/site-settings";
import { getT } from "@/lib/texts/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("kommersnart.metaTitle"),
    description: t("kommersnart.metaDescription"),
    robots: { index: false, follow: false },
  };
}

/**
 * Middleware skriver om alla sidor hit när kommer snart-läget är på (se
 * lib/coming-soon.ts). Är läget av finns inget att vänta på.
 */
export default async function ComingSoonPage() {
  const supabase = await createClient();
  const [site, t] = await Promise.all([fetchSiteSettings(supabase), getT()]);
  if (!site.coming_soon) redirect("/");

  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center bg-bg-soft px-5 py-16">
      <div className="flex w-full max-w-[460px] flex-col items-center text-center">
        <Logo title={site.name} className="h-8 w-auto text-text" />
        <div className="mt-10 text-[11px] font-semibold uppercase tracking-[0.18em] text-win">
          {t("kommersnart.eyebrow")}
        </div>
        <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight tracking-wide text-text sm:text-[34px]">
          {t("kommersnart.title", { site: site.name })}
        </h1>
        <p className="mt-4 max-w-[400px] text-[15px] leading-relaxed text-muted">
          {t("kommersnart.body", { site: site.name })}
        </p>
        <div className="mt-10 w-full rounded-[14px] border border-line bg-panel p-5 text-left">
          <PreviewCodeForm />
        </div>
        <p className="mt-6 text-[13px] text-muted">
          {t("kommersnart.adminQuestion")}{" "}
          <Link href="/admin">{t("kommersnart.adminLink")}</Link>
        </p>
      </div>
    </div>
  );
}
