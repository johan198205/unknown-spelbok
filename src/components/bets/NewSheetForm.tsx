"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { track } from "@/lib/analytics";
import { createClient } from "@/lib/supabase/client";
import { randomSheetSlug } from "@/lib/sheet-slug";
import { useT } from "@/components/TextsProvider";

export function NewSheetForm({
  onCreated,
  buttonLabel,
}: {
  onCreated?: (sheetId: string) => void;
  /** Flikraden i spelboken har ont om plats — där heter knappen "+ Ny". */
  buttonLabel?: string;
} = {}) {
  const router = useRouter();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(() => t("betform.newSheet.defaultName"));
  const [description, setDescription] = useState("");
  const [bankroll, setBankroll] = useState("10000");
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function create() {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("sheets")
      .insert({
        user_id: user.id,
        name: name.trim() || t("betform.newSheet.defaultName"),
        description: description.trim() || null,
        start_bankroll: Number(bankroll) || 0,
        is_public: isPublic,
        currency: "SEK",
        slug: randomSheetSlug(),
      })
      .select("id")
      .maybeSingle();

    setLoading(false);
    if (error) {
      alert(error.message || t("betform.newSheet.error"));
      return;
    }
    track({ event: "create_spelbok" });
    setOpen(false);
    if (data?.id) onCreated?.(data.id);
    router.refresh();
  }

  function close() {
    setOpen(false);
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {buttonLabel ?? t("betform.newSheet.trigger")}
      </Button>

      {/* Samma centrerade ruta som "Lägg nytt spel" i stället för ett
          formulär som fäller ut sig mitt i flikraden. */}
      {open ? (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center overflow-auto bg-[rgba(4,4,5,.72)] px-4 py-10 backdrop-blur-[4px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-sheet-title"
            className="animate-sbfade w-full max-w-[640px] rounded-[14px] border border-line-strong bg-panel p-[22px]"
            onSubmit={(e) => {
              e.preventDefault();
              if (!loading) void create();
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 id="new-sheet-title" className="font-display text-[22px] font-semibold">
                {t("betform.newSheet.title")}
              </h3>
              <button
                type="button"
                onClick={close}
                aria-label={t("betform.modal.close")}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line-strong text-lg text-muted hover:text-text"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label={t("betform.newSheet.name")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
              <Input
                label={t("betform.newSheet.bankroll")}
                type="number"
                value={bankroll}
                onChange={(e) => setBankroll(e.target.value)}
                className="font-mono-num"
              />
              <div className="sm:col-span-2">
                <Input
                  label={t("betform.newSheet.description")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t("betform.newSheet.descriptionPlaceholder")}
                  maxLength={200}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="flex items-start gap-2 text-sm text-text-soft">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="accent-win mt-0.5 h-4 w-4"
                  />
                  <span>
                    <span className="font-semibold text-text">{t("betform.newSheet.public")}</span>
                    {isPublic ? (
                      <span className="mt-0.5 block text-[12.5px] text-muted">
                        {t("betform.newSheet.publicHint")}
                      </span>
                    ) : null}
                  </span>
                </label>
              </div>
            </div>

            <div className="mt-[18px] flex gap-2.5">
              <Button type="submit" className="flex-1 py-[13px] text-[15px]" disabled={loading}>
                {loading ? t("betform.newSheet.creating") : t("betform.newSheet.create")}
              </Button>
              <Button variant="secondary" className="px-5 py-[13px]" onClick={close}>
                {t("betform.newSheet.cancel")}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
