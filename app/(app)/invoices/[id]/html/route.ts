import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { getInvoice } from "@/lib/invoice";
import { invoiceHtml } from "@/lib/invoice-html";
import { loadFontCss } from "@/lib/fonts";
import { withPrintToolbar } from "@/lib/print-toolbar";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUserId())) return new Response("Unauthorized", { status: 401 });
  const inv = await getInvoice(Number((await params).id));
  if (!inv) return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  const size = q.get("size") === "a5" ? "a5" : "a4";
  const co = await db.setting.findUniqueOrThrow({ where: { id: 1 } });
  const html = withPrintToolbar(invoiceHtml(inv, co, size, await loadFontCss()), { id: inv.id, size, autoPrint: q.get("print") === "1" });
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
