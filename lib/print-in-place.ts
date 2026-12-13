const FRAME_ID = "print-frame";

/**
 * صفحه‌ی صورتحساب را در یک قاب پنهان می‌سازد و پنجره‌ی چاپ مرورگر را همین‌جا باز می‌کند.
 * قاب تا چاپ بعدی می‌ماند، چون در بعضی مرورگرها حذف زودهنگامش چاپ را خالی یا لغو می‌کند.
 */
export async function printInPlace(url: string): Promise<void> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
  // پاسخ خطا یا انتقال به صفحه‌ی ورود نباید به‌جای صورتحساب چاپ شود
  if (!res.ok || res.redirected) throw new Error(String(res.status));
  const html = await res.text();

  document.getElementById(FRAME_ID)?.remove();
  const frame = document.createElement("iframe");
  frame.id = FRAME_ID;
  frame.title = "چاپ صورتحساب";
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  // بیرون از دید، ولی نه display:none که خروجی چاپ را خالی می‌کند
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:800px;height:1130px;border:0";
  const loaded = new Promise<void>((resolve) => frame.addEventListener("load", () => resolve(), { once: true }));
  frame.srcdoc = html;
  document.body.appendChild(frame);
  await loaded;

  const win = frame.contentWindow;
  if (!win) throw new Error("no frame");
  // پیش از چاپ، فونت‌ها کامل بارگذاری شوند
  await Promise.all(Array.from(win.document.fonts, (f) => f.load().catch(() => null)));
  await win.document.fonts.ready;
  win.focus();
  win.print();
}
