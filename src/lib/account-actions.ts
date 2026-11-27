"use server";

import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { accountDeletedEmail, passwordChangedEmail } from "@/lib/mail/auth-emails";
import { sendMail, siteUrl } from "@/lib/mail/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/texts/server";

async function usernameOf(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .maybeSingle();
  return (data?.username as string | undefined) ?? null;
}

/**
 * Bekräftelsemejlet efter bytt lösenord, både från inställningarna och från
 * /nytt-losenord. Skickas av oss i stället för Supabases egen notis, så att
 * det finns exakt en väg och mejlet ser ut som de andra.
 *
 * Bara om lösenordet faktiskt ändrades nyss (updated_at), så att anropet
 * inte kan användas för att skicka mejl i en loop.
 */
export async function notifyPasswordChanged(): Promise<void> {
  const user = await getSessionUser();
  if (!user?.email) return;
  const updated = user.updated_at ? Date.parse(user.updated_at) : 0;
  if (Date.now() - updated > 2 * 60 * 1000) return;

  const site = siteUrl();
  const result = await sendMail(
    passwordChangedEmail({
      to: user.email,
      username: await usernameOf(user.id),
      siteUrl: site,
      resetLink: `${site}/glomt-losenord`,
    })
  );
  if (!result.ok) console.error("[account] password mail", result.error);
}

export type DeleteAccountState = { error: string | null };

/**
 * Tar bort kontot i Supabase Auth. Profilen, spelböcker, spel, inlägg och
 * notiser följer med via on delete cascade (se db/account-deletion.sql).
 */
export async function deleteAccount(
  _prev: DeleteAccountState,
  formData: FormData
): Promise<DeleteAccountState> {
  const t = await getT();
  const user = await getSessionUser();
  if (!user) return { error: t("installningar.errors.notSignedIn") };

  const word = t("installningar.delete.confirmWord").trim().toUpperCase();
  const given = String(formData.get("confirm") ?? "").trim().toUpperCase();
  if (given !== word) {
    return { error: t("installningar.delete.confirmLabel", { word }) };
  }

  const username = await usernameOf(user.id);
  const admin = createAdminClient();

  // Profilbilden ligger i storage och följer inte med i någon cascade.
  const { data: files } = await admin.storage.from("avatars").list(user.id);
  if (files?.length) {
    await admin.storage
      .from("avatars")
      .remove(files.map((f) => `${user.id}/${f.name}`));
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account] delete", user.id, error);
    return { error: t("installningar.delete.failed") };
  }

  if (user.email) {
    const result = await sendMail(
      accountDeletedEmail({ to: user.email, username, siteUrl: siteUrl() })
    );
    if (!result.ok) console.error("[account] deleted mail", result.error);
  }

  // Användaren finns inte längre; rensa sessionskakorna.
  const supabase = await createClient();
  await supabase.auth.signOut().catch(() => {});
  redirect("/");
}
