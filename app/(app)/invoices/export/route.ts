import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { searchWhere } from "@/lib/invoice-search";
import { listXlsx } from "@/lib/invoice-xlsx";
import { xlsxResponse } from "@/lib/xlsx";

/** فهرست صورتحساب‌ها به‌صورت اکسل؛ با همان جستجوی صفحه‌ی اول (پارامتر q) */
export async function GET(req: Request) {
  if (!(await getUserId())) return new Response("Unauthorized", { status: 401 });
  const q = new URL(req.url).searchParams;
  const size = q.get("size") === "a5" ? "a5" : "a4";
  const invoices = await db.invoice.findMany({
    where: searchWhere((q.get("q") ?? "").trim()),
    select: {
      id: true,
      year: true,
      number: true,
      date: true,
      expenseAmount: true,
      customer: { select: { name: true } },
      _count: { select: { items: true } },
    },
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });
  const sums = invoices.length ? await db.invoiceItem.groupBy({ by: ["invoiceId"], where: { invoiceId: { in: invoices.map((i) => i.id) } }, _sum: { amount: true } }) : [];
  const sumOf = new Map(sums.map((x) => [x.invoiceId, x._sum.amount ?? 0]));
  const bytes = listXlsx(
    invoices.map((i) => ({
      year: i.year,
      number: i.number,
      date: i.date,
      customer: i.customer.name,
      items: i._count.items,
      subtotal: sumOf.get(i.id) ?? 0,
      expense: i.expenseAmount,
    })),
    size,
  );
  return xlsxResponse(bytes, "invoices.xlsx", "فهرست صورتحساب‌ها.xlsx");
}
