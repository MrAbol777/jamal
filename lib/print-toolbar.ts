/**
 * نوار بالای صفحه‌ی پیش‌نمایش (فقط روی صفحه، در چاپ دیده نمی‌شود): بازگشت، انتخاب اندازه و چاپ.
 * چاپ با خود مرورگر گوشی/کامپیوتر انجام می‌شود (در همان پنجره می‌توان «ذخیره به‌صورت PDF» را هم زد)
 * و به ساخت PDF روی سرور وابسته نیست.
 */
export function withPrintToolbar(html: string, opts: { id: number; size: "a4" | "a5"; autoPrint: boolean }): string {
  const { id, size, autoPrint } = opts;
  const link = (s: "a4" | "a5") =>
    `<a class="tb-size${s === size ? " on" : ""}" href="/invoices/${id}/html?size=${s}">${s.toUpperCase()}</a>`;
  const bar = `<style>
.tb{position:sticky;top:0;z-index:5;display:flex;gap:8px;align-items:center;padding:10px 12px;background:#1e3a5f;font-family:Vazirmatn,sans-serif;direction:rtl}
.tb a,.tb button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 14px;border-radius:10px;border:0;font:700 14px Vazirmatn,sans-serif;text-decoration:none;cursor:pointer;white-space:nowrap}
.tb .tb-back,.tb .tb-size{background:rgba(255,255,255,.14);color:#fff}
.tb .tb-size.on{background:#fff;color:#1e3a5f}
.tb .tb-print{background:#fff;color:#1e3a5f;margin-right:auto}
@media print{.tb{display:none!important}}
</style>
<nav class="tb" aria-label="ابزار چاپ">
<a class="tb-back" href="/invoices/${id}">بازگشت</a>${link("a4")}${link("a5")}
<button type="button" class="tb-print" onclick="window.print()">چاپ</button>
</nav>`;
  const auto = autoPrint
    ? `<script>window.addEventListener("load",function(){var go=function(){setTimeout(function(){window.print()},250)};document.fonts&&document.fonts.ready?document.fonts.ready.then(go):go()})</script>`
    : "";
  return html.replace(/<body([^>]*)>/, (m) => `${m}${bar}`).replace("</body>", `${auto}</body>`);
}
