"use client";

import { useRouter } from "next/navigation";
import { useT } from "@/components/TextsProvider";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const t = useT();
  const router = useRouter();

  async function onLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      className="flex h-9 cursor-pointer items-center rounded-[var(--radius-btn-sm)] border border-line-strong bg-transparent px-3.5 text-[13px] text-muted transition hover:border-line-hover hover:text-text"
    >
      {t("header.logout")}
    </button>
  );
}
