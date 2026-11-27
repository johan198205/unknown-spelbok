"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useT } from "@/components/TextsProvider";
import { track } from "@/lib/analytics";
import { useHasMounted } from "@/lib/hooks/useOnlineStatus";

export function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isIosDevice() {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

function isStandaloneDisplay() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(
      (navigator as Navigator & { standalone?: boolean }).standalone
    )
  );
}

function detectSupport() {
  if (typeof window === "undefined") return false;
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return false;
  }
  if (isIosDevice() && !isStandaloneDisplay()) return false;
  return true;
}

const noopSubscribe = () => () => {};

export function usePushNotifications() {
  const t = useT();
  const isSupported = useSyncExternalStore(noopSubscribe, detectSupport, () => false);
  const mounted = useHasMounted();
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [checked, setChecked] = useState(false);
  // Utan stöd finns inget att kontrollera — klart så fort vi är i webbläsaren.
  const ready = mounted && (!isSupported || checked);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Läser nuvarande behörighet och prenumeration en gång vid start.
  useEffect(() => {
    if (!detectSupport()) return;
    let cancelled = false;
    navigator.serviceWorker
      .getRegistration()
      .then((registration) => registration?.pushManager.getSubscription())
      .then(async (subscription) => {
        if (cancelled) return;
        setPermission(Notification.permission);
        setIsSubscribed(Boolean(subscription));
        if (subscription) {
          await fetch("/api/push/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(subscription.toJSON()),
          }).catch(() => null);
        }
        if (!cancelled) setChecked(true);
      })
      .catch(() => {
        if (!cancelled) setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const subscribe = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        throw new Error(t("pwa.push.error.noKeys"));
      }

      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        throw new Error(t("pwa.push.error.notGranted"));
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        id?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.ok || !data.id) {
        throw new Error(data?.error || t("pwa.push.error.saveFailed"));
      }

      setIsSubscribed(true);
      track({ event: "push_subscribe" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("pwa.push.error.enableFailed")
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  const unsubscribe = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      const endpoint = subscription?.endpoint;

      if (subscription) {
        await subscription.unsubscribe();
      }

      if (endpoint) {
        const res = await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(data?.error || t("pwa.push.error.disableFailed"));
        }
      }

      setIsSubscribed(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("pwa.push.error.disableFailed")
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  return {
    isSupported,
    permission,
    isSubscribed,
    ready,
    loading,
    error,
    subscribe,
    unsubscribe,
  };
}
