"use client";

import { useState, useSyncExternalStore } from "react";
import { IconDownload, IconInvoice, IconPrinter, IconShare, IconSpinner, IconTable } from "@/components/icons";
import { printInPlace } from "@/lib/print-in-place";

type Size = "a4" | "a5";
const KEY = "paper-size";
const EVENT = "paper-size-change";

/** اندازه‌ی کاغذ انتخابی روی همین دستگاه به خاطر سپرده می‌شود */
function usePaperSize(): [Size, (s: Size) => void] {
  const size = useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVENT, cb);
      return () => window.removeEventListener(EVENT, cb);
    },
    (): Size => {
      try {
        return localStorage.getItem(KEY) === "a5" ? "a5" : "a4";
      } catch {
        return "a4";
      }
    },
    (): Size => "a4",
  );
  const set = (s: Size) => {
    try {
      localStorage.setItem(KEY, s);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [size, set];
}

function saveFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const canShareFile = (file: File) => typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });

/** چاپ، اشتراک‌گذاری و دانلود صورتحساب */
export function OutputActions({ id, fileBase }: { id: number; fileBase: string }) {
  const [size, setSize] = usePaperSize();
  const [busy, setBusy] = useState<"print" | "share" | "download" | null>(null);
  const [ready, setReady] = useState<File | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function makePdf(): Promise<File> {
    const res = await fetch(`/invoices/${id}/pdf?size=${size}`, { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    return new File([await res.blob()], `${fileBase} ${size.toUpperCase()}.pdf`, { type: "application/pdf" });
  }

  async function send(file: File) {
    try {
      await navigator.share({ files: [file], title: fileBase });
      setReady(null);
    } catch (e) {
      const name = (e as Error).name;
      if (name === "AbortError") return setReady(null); // کاربر پنجره‌ی اشتراک را بست
      // ساخت فایل طول کشیده و مرورگر اجازه‌ی بازکردن خودکار نمی‌دهد: با یک لمس دیگر ارسال می‌شود
      if (name === "NotAllowedError") return setReady(file);
      saveFile(file);
      setReady(null);
      setMessage({ tone: "ok", text: "اشتراک مستقیم انجام نشد؛ فایل دانلود شد و می‌توانید آن را بفرستید." });
    }
  }

  async function run(kind: "share" | "download") {
    if (busy) return;
    setBusy(kind);
    setReady(null);
    setMessage(null);
    try {
      const file = await makePdf();
      if (kind === "download") {
        saveFile(file);
        setMessage({ tone: "ok", text: "فایل PDF دانلود شد." });
      } else if (canShareFile(file)) {
        await send(file);
      } else {
        saveFile(file);
        setMessage({ tone: "ok", text: "این مرورگر اشتراک مستقیم ندارد؛ فایل دانلود شد و می‌توانید در واتساپ یا تلگرام بفرستید." });
      }
    } catch {
      setMessage({ tone: "error", text: "ساخت PDF انجام نشد. دوباره بزنید، یا از دکمه «چاپ» گزینه‌ی «ذخیره به‌صورت PDF» را انتخاب کنید." });
    } finally {
      setBusy(null);
    }
  }

  async function print() {
    if (busy) return;
    const url = `/invoices/${id}/html?size=${size}`;
    // روی گوشی چاپ از قاب پنهان قابل‌اعتماد نیست؛ همان صفحه‌ی پیش‌نمایش با پنجره‌ی چاپ باز می‌شود
    if (!window.matchMedia("(pointer: fine)").matches) return window.location.assign(`${url}&print=1`);
    setBusy("print");
    setReady(null);
    setMessage(null);
    try {
      await printInPlace(url);
    } catch {
      setMessage({ tone: "error", text: "چاپ انجام نشد. دوباره بزنید، یا «پیش‌نمایش صورتحساب» را باز کنید و از آن‌جا چاپ کنید." });
    } finally {
      setBusy(null);
    }
  }

  const choose = (s: Size) => {
    setSize(s);
    setReady(null);
  };

  return (
    <section className="card !p-3 space-y-3" aria-label="خروجی صورتحساب">
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold text-slate-600 px-1 whitespace-nowrap">اندازه کاغذ</span>
        <div className="seg flex-1" role="group" aria-label="اندازه کاغذ">
          {(["a4", "a5"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={size === s} onClick={() => choose(s)}>
              {s.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="btn btn-primary w-full !min-h-16 !text-lg" disabled={busy !== null} onClick={print}>
        {busy === "print" ? <IconSpinner size={26} /> : <IconPrinter size={26} />}
        {busy === "print" ? "در حال آماده‌سازی…" : `چاپ ${size.toUpperCase()}`}
      </button>

      <div className="grid grid-cols-3 gap-2">
        <button type="button" className="btn btn-soft action-tile" disabled={busy !== null} onClick={() => run("share")}>
          {busy === "share" ? <IconSpinner size={24} /> : <IconShare size={24} />}
          اشتراک
        </button>
        <button type="button" className="btn btn-soft action-tile" disabled={busy !== null} onClick={() => run("download")}>
          {busy === "download" ? <IconSpinner size={24} /> : <IconDownload size={24} />}
          دانلود
        </button>
        {/* اکسل با تنظیم صفحه‌ی همین اندازه‌ی کاغذ ساخته می‌شود تا مستقیم چاپ شود */}
        <a href={`/invoices/${id}/xlsx?size=${size}`} className="btn btn-soft action-tile" download>
          <IconTable size={24} />
          اکسل
        </a>
      </div>

      <div aria-live="polite" className="space-y-2">
        {(busy === "share" || busy === "download") && <p className="text-sm text-muted text-center">در حال ساخت فایل PDF…</p>}
        {ready && (
          <button type="button" className="btn btn-primary w-full" onClick={() => send(ready)}>
            <IconShare size={20} />
            فایل آماده است؛ ارسال کن
          </button>
        )}
        {message && <p className={`alert ${message.tone === "ok" ? "alert-ok" : "alert-error"}`}>{message.text}</p>}
      </div>

      <a href={`/invoices/${id}/html?size=${size}`} className="btn btn-ghost w-full !min-h-11 text-sm">
        <IconInvoice size={18} />
        پیش‌نمایش صورتحساب
      </a>
    </section>
  );
}
