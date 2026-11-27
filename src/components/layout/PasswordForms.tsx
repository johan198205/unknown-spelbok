"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Panel } from "@/components/ui/Panel";
import { useT } from "@/components/TextsProvider";
import { notifyPasswordChanged } from "@/lib/account-actions";
import { createClient } from "@/lib/supabase/client";

export const MIN_PASSWORD_LENGTH = 8;

function Shell({ children }: { children: React.ReactNode }) {
  const t = useT();
  return (
    <div className="flex flex-1 items-center justify-center px-5 py-12">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 text-center">
          <Logo title={t("auth.brand")} className="mx-auto h-8 w-auto text-text" />
        </div>
        <Panel className="p-[26px]">{children}</Panel>
        <div className="mt-[18px] text-center">
          <Link
            href="/login"
            className="text-[13.5px] text-muted no-underline hover:text-text hover:underline"
          >
            {t("auth.forgot.back")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[9px] border border-[rgba(255,92,108,.35)] bg-[rgba(255,92,108,.1)] px-3 py-2.5 text-sm text-[#FF8A96]">
      {children}
    </div>
  );
}

function ForgotPasswordInner() {
  const t = useT();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  // /auth/confirm skickar hit med ?error= när länken har gått ut.
  const [error, setError] = useState<string | null>(searchParams.get("error"));
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    // Hooken bygger länken till /nytt-losenord själv; redirectTo måste
    // ändå vara en tillåten adress i Supabase.
    const redirectTo = new URL("/nytt-losenord", window.location.origin).toString();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo }
    );
    setLoading(false);
    if (resetError) {
      setError(resetError.message || t("auth.error.generic"));
      return;
    }
    // Samma besked oavsett om kontot finns, så att formuläret inte avslöjar
    // vilka adresser som är registrerade.
    setSentTo(email.trim());
  }

  return (
    <Shell>
      <h1 className="mb-1.5 font-display text-[22px] font-semibold">
        {sentTo ? t("auth.forgot.sentTitle") : t("auth.forgot.title")}
      </h1>
      {sentTo ? (
        <p className="text-[14px] leading-relaxed text-muted">
          {t("auth.forgot.sentBody", { email: sentTo })}
        </p>
      ) : (
        <>
          <p className="mb-5 text-[14px] leading-relaxed text-muted">
            {t("auth.forgot.body")}
          </p>
          <form onSubmit={onSubmit} className="space-y-3.5">
            <Input
              label={t("auth.field.email")}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.field.emailPlaceholder")}
              autoComplete="email"
              required
            />
            {error ? <ErrorBox>{error}</ErrorBox> : null}
            <Button type="submit" variant="accent" className="w-full" disabled={loading}>
              {loading ? t("auth.submit.loading") : t("auth.forgot.submit")}
            </Button>
          </form>
        </>
      )}
    </Shell>
  );
}

export function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordInner />
    </Suspense>
  );
}

export function ResetPasswordPage() {
  const t = useT();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t("auth.reset.tooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("auth.reset.mismatch"));
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setLoading(false);
      setError(updateError.message || t("auth.error.generic"));
      return;
    }
    await notifyPasswordChanged().catch(() => {});
    router.push("/hem");
    router.refresh();
  }

  return (
    <Shell>
      <h1 className="mb-1.5 font-display text-[22px] font-semibold">
        {t("auth.reset.title")}
      </h1>
      <p className="mb-5 text-[14px] leading-relaxed text-muted">
        {t("auth.reset.body")}
      </p>
      <form onSubmit={onSubmit} className="space-y-3.5">
        <Input
          label={t("auth.reset.password")}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
        />
        <Input
          label={t("auth.reset.confirm")}
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          required
        />
        {error ? <ErrorBox>{error}</ErrorBox> : null}
        <Button type="submit" variant="accent" className="w-full" disabled={loading}>
          {loading ? t("auth.submit.loading") : t("auth.reset.submit")}
        </Button>
      </form>
    </Shell>
  );
}
