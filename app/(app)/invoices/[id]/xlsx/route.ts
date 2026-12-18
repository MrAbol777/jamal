import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { getInvoice } from "@/lib/invoice";
import { statementXlsx } from "@/lib/invoice-xlsx";
import { xlsxResponse } from "@/lib/xlsx";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUserId())) return new Response("Unauthorized", { status: 401 });
  const inv = await getInvoice(Number((await params).id));
  if (!inv) return new Response("Not found", { status: 404 });
  const size = new URL(req.url).searchParams.get("size") === "a5" ? "a5" : "a4";
  const co = await db.setting.findUniqueOrThrow({ where: { id: 1 } });
  const no = `${inv.year}${String(inv.number).padStart(4, "0")}`;
  const nice = `صورتحساب ${inv.customer.name} ${no} ${size.toUpperCase()}.xlsx`.replace(/[\\/:*?"<>|]/g, "-");
  return xlsxResponse(statementXlsx(inv, co, size), `invoice-${no}-${size}.xlsx`, nice);
}
