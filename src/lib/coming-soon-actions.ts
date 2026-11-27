"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  isValidPreviewCode,
  PREVIEW_COOKIE,
  PREVIEW_COOKIE_MAX_AGE,
} from "@/lib/coming-soon";
import { readPreviewCode } from "@/lib/coming-soon.server";

export type UnlockState = { error: boolean };

/**
 * Formuläret på /kommer-snart. Läser koden färskt i stället för via
 * middlewarens cache, så en nyss bytt kod gäller direkt.
 */
export async function unlockPreview(
  _prev: UnlockState,
  formData: FormData
): Promise<UnlockState> {
  const candidate = String(formData.get("code") ?? "");
  const code = await readPreviewCode();
  if (!isValidPreviewCode(candidate, code)) return { error: true };

  (await cookies()).set(PREVIEW_COOKIE, code, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PREVIEW_COOKIE_MAX_AGE,
  });
  redirect("/");
}
