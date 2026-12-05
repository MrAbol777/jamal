import { getCloudflareContext } from "@opennextjs/cloudflare";

let cached: string | null = null;

/** فونت فاکتور از فایل‌های ثابت خوانده و داخل HTML جاسازی می‌شود (Workers دیسک ندارد) */
export async function loadFontCss(): Promise<string> {
  if (cached) return cached;
  const { env } = getCloudflareContext();
  const face = async (file: string, weight: number) => {
    const res = await env.ASSETS!.fetch(new URL(`/fonts/${file}`, "https://assets.local"));
    if (!res.ok) throw new Error(`font ${file}: ${res.status}`);
    const b64 = Buffer.from(await res.arrayBuffer()).toString("base64");
    return `@font-face{font-family:Vazirmatn;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
  };
  cached = (await face("Vazirmatn-Regular.woff2", 400)) + (await face("Vazirmatn-Bold.woff2", 700));
  return cached;
}
