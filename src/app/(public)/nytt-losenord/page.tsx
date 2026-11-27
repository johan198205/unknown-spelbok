import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ResetPasswordPage } from "@/components/layout/PasswordForms";

/** Nås via länken i glömt lösenord-mejlet, som loggar in via /auth/confirm. */
export default async function NyttLosenordPage() {
  if (!(await getSessionUser())) redirect("/glomt-losenord");
  return <ResetPasswordPage />;
}
