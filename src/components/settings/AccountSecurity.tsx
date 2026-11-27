"use client";

import Link from "next/link";
import { FormEvent, useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Panel } from "@/components/ui/Panel";
import { useT } from "@/components/TextsProvider";
import { ErrorBox, MIN_PASSWORD_LENGTH } from "@/components/layout/PasswordForms";
import { deleteAccount, notifyPasswordChanged } from "@/lib/account-actions";
import { createClient } from "@/lib/supabase/client";

/**
 * Byt lösenord. Nuvarande lösenord kontrolleras med en ny inloggning innan
 * det byts, så att en lånad, upplåst telefon inte räcker för att ta över
 * kontot. Konton som bara loggar in med Google saknar lösenord och sätter
 * ett nytt utan den kontrollen.
 */
export function ChangePasswordCard({
  email,
  hasPassword,
}: {
  email: string;
  hasPassword: boolean;
}) {
  const t = useT();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t("installningar.password.tooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("installningar.password.mismatch"));
      return;
    }

    setLoading(true);
    const supabase = createClient();
    if (hasPassword) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: current,
      });
      if (signInError) {
        setLoading(false);
        setError(t("installningar.password.wrongCurrent"));
        return;
      }
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setLoading(false);
      setError(updateError.message);
      return;
    }
    await notifyPasswordChanged().catch(() => {});
    setLoading(false);
    setSaved(true);
    setCurrent("");
    setPassword("");
    setConfirm("");
  }

  return (
    <Panel className="p-[18px]">
      <h2 className="mb-1.5 font-display text-lg font-semibold">
        {t("installningar.password.title")}
      </h2>
      <p className="mb-4 text-[14px] text-muted">
        {hasPassword
          ? t("installningar.password.body")
          : t("installningar.password.bodyNoPassword")}
      </p>
      <form onSubmit={onSubmit} className="max-w-[420px] space-y-3.5">
        {hasPassword ? (
          <Input
            label={t("installningar.password.current")}
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
            required
          />
        ) : null}
        <Input
          label={t("installningar.password.new")}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
        />
        <Input
          label={t("installningar.password.confirm")}
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
        />
        {error ? <ErrorBox>{error}</ErrorBox> : null}
        {saved ? (
          <div className="rounded-[9px] border border-win/40 bg-win/10 px-3 py-2.5 text-sm text-win">
            {t("installningar.password.saved")}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={loading}>
            {loading
              ? t("installningar.password.saving")
              : hasPassword
                ? t("installningar.password.submit")
                : t("installningar.password.submitSet")}
          </Button>
          {hasPassword ? (
            <Link
              href="/glomt-losenord"
              className="text-[13px] font-semibold text-muted no-underline hover:text-text hover:underline"
            >
              {t("installningar.password.forgot")}
            </Link>
          ) : null}
        </div>
      </form>
    </Panel>
  );
}

/** Avsluta konto: två steg, och bekräftelseordet måste skrivas in. */
export function DeleteAccountCard() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(deleteAccount, {
    error: null,
  });
  const word = t("installningar.delete.confirmWord");

  return (
    <Panel className="border-loss/30 p-[18px]">
      <h2 className="mb-1.5 font-display text-lg font-semibold">
        {t("installningar.delete.title")}
      </h2>
      <p className="mb-4 text-[14px] text-muted">
        {t("installningar.delete.body")}
      </p>
      {open ? (
        <form action={formAction} className="max-w-[420px] space-y-3.5">
          <Input
            name="confirm"
            label={t("installningar.delete.confirmLabel", { word })}
            placeholder={word}
            autoComplete="off"
            required
          />
          {state.error ? <ErrorBox>{state.error}</ErrorBox> : null}
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" variant="danger" disabled={pending}>
              {pending
                ? t("installningar.delete.deleting")
                : t("installningar.delete.submit")}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              {t("installningar.delete.cancel")}
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="danger" onClick={() => setOpen(true)}>
          {t("installningar.delete.open")}
        </Button>
      )}
    </Panel>
  );
}
