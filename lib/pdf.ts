import puppeteer from "@cloudflare/puppeteer";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** ساخت PDF با Browser Rendering کلادفلر (پلن رایگان: ۱۰ دقیقه مرورگر در روز) */
export async function htmlToPdf(html: string, size: "a4" | "a5" = "a4"): Promise<Buffer> {
  const { env } = getCloudflareContext();
  const browser = await puppeteer.launch(env.BROWSER);
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const pdf = await page.pdf({
      format: size === "a5" ? "a5" : "a4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, bottom: 0, left: 0, right: 0 },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
