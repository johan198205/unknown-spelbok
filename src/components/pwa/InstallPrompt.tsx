"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/TextsProvider";
import { useHasMounted } from "@/lib/hooks/useOnlineStatus";

const DISMISS_KEY = "spelbok.install.dismissedAt";
const DISMISS_DAYS = 14;

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function isIos() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // @ts-expect-error iOS Safari
    window.navigator.standalone === true
  );
}

function wasDismissedRecently() {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Date.now() - ts < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function InstallPrompt({ betCount }: { betCount: number }) {
  const t = useT();
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);
  const mounted = useHasMounted();
  const [hidden, setHidden] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);

  useEffect(() => {
    if (isStandalone() || wasDismissedRecently()) return;

    const onBip = (e: Event) => {
      e.preventDefault();
      deferred.current = e as BeforeInstallPromptEvent;
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  const visible =
    mounted &&
    !hidden &&
    betCount >= 3 &&
    !isStandalone() &&
    !wasDismissedRecently();

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setHidden(true);
    setIosHelp(false);
  }

  async function install() {
    if (deferred.current) {
      await deferred.current.prompt();
      const choice = await deferred.current.userChoice;
      deferred.current = null;
      if (choice.outcome === "accepted") {
        setHidden(true);
        return;
      }
      dismiss();
      return;
    }
    if (isIos()) {
      setIosHelp(true);
      return;
    }
    dismiss();
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-x-3 bottom-[108px] z-[55] lg:hidden">
      {iosHelp ? (
        <div className="rounded-[14px] border border-line bg-panel p-4 shadow-[0_18px_50px_rgba(0,0,0,.55)]">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="font-semibold">{t("pwa.install.title")}</div>
            <button type="button" onClick={dismiss} className="text-muted">
              ×
            </button>
          </div>
          <ol className="space-y-2 text-sm text-muted">
            <li>{t("pwa.install.ios.step1")}</li>
            <li>{t("pwa.install.ios.step2")}</li>
            <li>{t("pwa.install.ios.step3")}</li>
          </ol>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-[14px] border border-line bg-panel px-3 py-3 shadow-[0_18px_50px_rgba(0,0,0,.55)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt=""
            className="h-10 w-10 rounded-[10px]"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">
              {t("pwa.install.title")}
            </div>
            <div className="truncate text-[12px] text-muted">
              {t("pwa.install.subtitle")}
            </div>
          </div>
          <button
            type="button"
            onClick={install}
            className="rounded-[10px] bg-cta px-3 py-2 text-[13px] font-bold text-cta-ink"
          >
            {t("pwa.install.add")}
          </button>
          <button type="button" onClick={dismiss} className="px-1 text-muted" aria-label={t("pwa.install.close")}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
