"use client";

import { useEffect, useSyncExternalStore } from "react";
import { IconDownload } from "@/components/icons";

type InstallEvent = Event & { prompt: () => Promise<unknown> };
type State = "installed" | "prompt" | "ios" | "manual";

let installEvent: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// رویداد نصب ممکن است زود شلیک شود، برای همین همین‌جا (بیرون از کامپوننت) گرفته می‌شود
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e as InstallEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    installEvent = null;
    installed = true;
    emit();
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function snapshot(): State {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (installed || standalone) return "installed";
  if (installEvent) return "prompt";
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : "manual";
}

/** ثبت service worker (فقط در نسخه‌ی اصلی، نه هنگام توسعه) */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

/** دکمه یا راهنمای نصب برنامه روی گوشی/کامپیوتر؛ اگر نصب شده باشد چیزی نشان نمی‌دهد */
export function InstallApp() {
  const state = useSyncExternalStore(subscribe, snapshot, (): State => "installed");
  if (state === "installed") return null;

  if (state === "prompt") {
    return (
      <button
        type="button"
        className="btn btn-soft w-full"
        onClick={async () => {
          const e = installEvent;
          if (!e) return;
          installEvent = null; // هر رویداد فقط یک بار قابل استفاده است
          await e.prompt();
          emit();
        }}
      >
        <IconDownload size={20} />
        نصب برنامه روی این دستگاه
      </button>
    );
  }

  return (
    <details className="text-sm text-muted text-center">
      <summary className="cursor-pointer font-bold min-h-11 content-center">نصب برنامه روی این دستگاه</summary>
      <p className="leading-7">
        {state === "ios"
          ? "در Safari دکمه‌ی «اشتراک‌گذاری» (مربع با فلش رو به بالا) را بزنید و «Add to Home Screen» را انتخاب کنید."
          : "در کامپیوتر، آیکن نصب کنار نوار آدرس یا منوی مرورگر (⋮ ← Install / Apps) را بزنید. در گوشی، منوی مرورگر و بعد «نصب برنامه» یا «Add to Home screen»."}
      </p>
    </details>
  );
}
