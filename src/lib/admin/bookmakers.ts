"use server";

import { revalidatePath } from "next/cache";
import { logAdmin } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth";
import { isEditor } from "@/lib/coupons-server";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import type { Bookmaker } from "@/lib/types";

const WINDOW_DAYS = 30;

export type BookmakerRow = Bookmaker & { clicks30: number };

export type ClickPoint = { date: string; count: number };

export type BookmakerInput = {
  id?: string | null;
  name: string;
  slug: string;
  logo_url: string | null;
  hero_url?: string | null;
  hero_filename?: string | null;
  hero_uploaded_at?: string | null;
  rating: number | null;
  rank?: number | null;
  bonus: string | null;
  bonus_value: number | null;
  badge?: string | null;
  wagering?: string | null;
  bonus2_label?: string | null;
  bonus2_value?: string | null;
  terms: string | null;
  terms_url: string | null;
  extra_disclaimer: string | null;
  age_limit?: number | null;
  usp: string | null;
  review: string | null;
  plus: string[];
  minus: string[];
  payments: string[];
  fast_payout: boolean;
  brand_color: string | null;
  brand_color2?: string | null;
  withdrawal_time: string | null;
  tracking_url: string | null;
  tags?: string[];
  license?: string | null;
  active: boolean;
};

export type SaveResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Stockholm",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dayKey(value: string | Date) {
  return dayFormat.format(new Date(value));
}

function windowStartIso() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - (WINDOW_DAYS - 1));
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

function emptyDayCounts() {
  const counts = new Map<string, number>();
  for (let i = WINDOW_DAYS - 1; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    counts.set(dayKey(d), 0);
  }
  return counts;
}

function cleanList(values: string[] | null | undefined) {
  return (values ?? []).map((v) => v.trim()).filter(Boolean);
}

function textOrNull(value: string | null | undefined) {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed : null;
}

function clampRating(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return null;
  return Math.round(Math.min(5, Math.max(0, value)) * 10) / 10;
}

function writeError(error: { code?: string; message: string }) {
  if (error.code === "23505") {
    return "Slugen används redan av ett annat spelbolag.";
  }
  return error.message;
}

function revalidateBookmakers() {
  revalidatePath("/admin/spelbolag");
  revalidatePath("/spelbolag");
}

export async function getBookmakersWithClicks(): Promise<BookmakerRow[]> {
  await requireAdmin();
  const supabase = await createClient();

  const [bookmakers, clicks] = await Promise.all([
    supabase.from("bookmakers").select("*").order("rank").order("name"),
    supabase
      .from("affiliate_clicks")
      .select("bookmaker_id")
      .gte("clicked_at", windowStartIso()),
  ]);

  if (bookmakers.error) throw new Error(bookmakers.error.message);

  const counts = new Map<string, number>();
  for (const click of clicks.data ?? []) {
    counts.set(click.bookmaker_id, (counts.get(click.bookmaker_id) ?? 0) + 1);
  }

  return (bookmakers.data ?? []).map((b) => ({
    ...b,
    clicks30: counts.get(b.id) ?? 0,
  }));
}

export async function getClicksSeries(
  bookmakerId: string
): Promise<ClickPoint[]> {
  await requireAdmin();
  const supabase = await createClient();

  const { data } = await supabase
    .from("affiliate_clicks")
    .select("clicked_at")
    .eq("bookmaker_id", bookmakerId)
    .gte("clicked_at", windowStartIso());

  const counts = emptyDayCounts();
  for (const row of data ?? []) {
    const key = dayKey(row.clicked_at);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return [...counts.entries()].map(([date, count]) => ({ date, count }));
}

export async function reorderBookmakers(ids: string[]) {
  await requireAdmin();
  if (!ids.length) return;

  const supabase = await createClient();
  const updatedAt = new Date().toISOString();

  const results = await Promise.all(
    ids.map((id, index) =>
      supabase
        .from("bookmakers")
        .update({ rank: index + 1, updated_at: updatedAt })
        .eq("id", id)
    )
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  await logAdmin("bookmaker.reordered", "rankordningen", { count: ids.length });
  revalidateBookmakers();
}

export async function saveBookmaker(input: BookmakerInput): Promise<SaveResult> {
  await requireAdmin();

  const name = input.name.trim();
  if (!name) return { ok: false, error: "Namn krävs." };

  const logo = textOrNull(input.logo_url);
  if (!logo) return { ok: false, error: "Logotyp krävs." };

  const slug = slugify(input.slug?.trim() || name);
  if (!slug) return { ok: false, error: "Slug krävs." };

  const supabase = await createClient();
  const heroUrl = textOrNull(input.hero_url);
  const payload = {
    name,
    slug,
    logo_url: logo,
    hero_url: heroUrl,
    hero_filename: heroUrl ? textOrNull(input.hero_filename) : null,
    hero_uploaded_at: heroUrl
      ? textOrNull(input.hero_uploaded_at) || new Date().toISOString()
      : null,
    rating: clampRating(input.rating),
    bonus: textOrNull(input.bonus),
    bonus_value: Math.max(0, Math.round(Number(input.bonus_value) || 0)),
    badge: textOrNull(input.badge),
    wagering: textOrNull(input.wagering),
    bonus2_label: textOrNull(input.bonus2_label),
    bonus2_value: textOrNull(input.bonus2_value),
    terms: textOrNull(input.terms),
    terms_url: textOrNull(input.terms_url),
    extra_disclaimer: textOrNull(input.extra_disclaimer),
    age_limit: input.age_limit ? Math.round(input.age_limit) : 18,
    usp: textOrNull(input.usp),
    review: textOrNull(input.review),
    plus: cleanList(input.plus),
    minus: cleanList(input.minus),
    payments: cleanList(input.payments),
    fast_payout: !!input.fast_payout,
    brand_color: textOrNull(input.brand_color),
    brand_color2: textOrNull(input.brand_color2),
    withdrawal_time: textOrNull(input.withdrawal_time),
    tracking_url: textOrNull(input.tracking_url),
    tags: cleanList(input.tags),
    license: textOrNull(input.license),
    active: input.active !== false,
    updated_at: new Date().toISOString(),
  };

  const wantedRank =
    input.rank != null && Number.isFinite(input.rank)
      ? Math.max(1, Math.round(input.rank))
      : null;

  if (input.id) {
    const row = wantedRank ? { ...payload, rank: wantedRank } : payload;
    let { error } = await supabase
      .from("bookmakers")
      .update(row)
      .eq("id", input.id);
    // Innan db/bookmaker-age-limit.sql är körd finns inte kolumnen. Med
    // standardgränsen 18 sparas resten ändå; 21+ kräver migreringen.
    if (error && /age_limit/.test(error.message) && payload.age_limit === 18) {
      const { age_limit: _skip, ...rest } = row;
      void _skip;
      ({ error } = await supabase.from("bookmakers").update(rest).eq("id", input.id));
    }
    // Samma sak för andra brandfärgen innan db/bookmaker-brand-gradient.sql.
    if (error && /brand_color2/.test(error.message) && !payload.brand_color2) {
      const { brand_color2: _skip, ...rest } = row;
      void _skip;
      ({ error } = await supabase.from("bookmakers").update(rest).eq("id", input.id));
    }
    if (error) {
      return {
        ok: false,
        error: /age_limit/.test(error.message)
          ? "Åldersgränsen kräver db/bookmaker-age-limit.sql — kör den i Supabase först."
          : /brand_color2/.test(error.message)
            ? "Toningen kräver db/bookmaker-brand-gradient.sql — kör den i Supabase först."
            : writeError(error),
      };
    }

    await logAdmin("bookmaker.updated", `spelbolag ${name}`, {
      id: input.id,
      slug,
      active: payload.active,
    });
    revalidateBookmakers();
    return { ok: true, id: input.id };
  }

  const { data: last } = await supabase
    .from("bookmakers")
    .select("rank")
    .order("rank", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("bookmakers")
    .insert({ ...payload, rank: wantedRank ?? (last?.rank ?? 0) + 1 })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error ? writeError(error) : "Kunde inte skapa spelbolaget.",
    };
  }

  await logAdmin("bookmaker.created", `spelbolag ${name}`, { id: data.id, slug });
  revalidateBookmakers();
  return { ok: true, id: data.id };
}

export async function toggleBookmakerActive(id: string, active: boolean) {
  await requireAdmin();
  const supabase = await createClient();

  const { data: row } = await supabase
    .from("bookmakers")
    .select("name")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase
    .from("bookmakers")
    .update({ active, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);

  await logAdmin(
    active ? "bookmaker.published" : "bookmaker.unpublished",
    `spelbolag ${row?.name ?? id}`,
    { id, active }
  );
  revalidateBookmakers();
}

/** Banneruppladdning från redaktionsläge på /spelbolag. */
export async function saveBookmakerHero(input: {
  id: string;
  hero_url: string;
  hero_filename: string;
}): Promise<SaveResult> {
  if (!(await isEditor())) {
    return { ok: false, error: "Kräver redaktionsroll." };
  }

  const heroUrl = textOrNull(input.hero_url);
  if (!heroUrl) return { ok: false, error: "Bild-URL saknas." };

  const { createAdminClient } = await import("@/lib/supabase/admin");
  const supabase = createAdminClient();
  const uploadedAt = new Date().toISOString();
  const { error } = await supabase
    .from("bookmakers")
    .update({
      hero_url: heroUrl,
      hero_filename: textOrNull(input.hero_filename),
      hero_uploaded_at: uploadedAt,
      updated_at: uploadedAt,
    })
    .eq("id", input.id);

  if (error) return { ok: false, error: writeError(error) };

  await logAdmin("bookmaker.hero_uploaded", `banner ${input.id}`, {
    id: input.id,
    filename: input.hero_filename,
  });
  revalidateBookmakers();
  return { ok: true, id: input.id };
}
