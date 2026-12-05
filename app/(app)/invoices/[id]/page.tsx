import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { calcTotals, getInvoice } from "@/lib/invoice";
import { fmtInvoiceNo, fmtRial } from "@/lib/format";
import { dateToJ, fmtJ, todayJ } from "@/lib/jalali";
import { PageHeader } from "@/components/page-header";
import { IconPencil } from "@/components/icons";
import { OutputActions } from "./output-actions";
import { StatementRows, type RowData } from "./rows";

export const dynamic = "force-dynamic";

export default async function StatementPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ add?: string }>;
}) {
  const autoAdd = (await searchParams).add === "1";
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [inv, products] = await Promise.all([
    getInvoice(id),
    db.product.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, price: true } }),
  ]);
  if (!inv) notFound();

  const t = calcTotals(inv.items, inv.expenseAmount);
  // ترتیب چاپ (تاریخ صعودی) → شماره ردیف؛ نمایش: جدیدترین بالا
  const rows: RowData[] = inv.items
    .map((it, i) => ({
      id: it.id,
      no: i + 1,
      date: dateToJ(it.date),
      dateStr: fmtJ(it.date),
      havaleNo: it.havaleNo,
      productId: it.productId,
      productName: it.productName,
      weight: it.weight,
      fee: it.fee,
      amount: it.amount,
    }))
    .reverse();

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <PageHeader
        // نام مشتری مهم‌ترین بخش عنوان است؛ روی گوشی به‌جای بریده شدن به خط بعد می‌رود
        title={<span className="whitespace-normal break-words">صورتحساب {inv.customer.name}</span>}
        sub={`${fmtInvoiceNo(inv.year, inv.number)} · ${fmtJ(inv.date)}`} back="/">
        <Link href={`/invoices/${id}/edit`} className="icon-btn" aria-label="ویرایش تاریخ و هزینه صورتحساب" title="ویرایش">
          <IconPencil size={20} />
        </Link>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <section className="card" aria-label="جمع صورتحساب">
          <dl className="space-y-1.5 text-[0.95rem]">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">جمع کل صورتحساب</dt>
              <dd className="tabular-nums">{fmtRial(t.subtotal)} ریال</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted truncate">{inv.expenseTitle || "هزینه"}</dt>
              <dd className="tabular-nums">{fmtRial(t.expense)} ریال</dd>
            </div>
            <div className="flex justify-between items-baseline gap-2 border-t border-line pt-2 mt-1">
              <dt className="font-bold">مانده حساب</dt>
              <dd className="font-bold text-xl tabular-nums text-brand">
                {fmtRial(t.balance)} <span className="text-xs font-normal text-muted">ریال</span>
              </dd>
            </div>
          </dl>
        </section>

        <OutputActions id={id} fileBase={`صورتحساب ${inv.customer.name} ${inv.year}${String(inv.number).padStart(4, "0")}`.replace(/[\\/:*?"<>|]/g, "-")} />
      </div>

      <StatementRows invoiceId={id} rows={rows} products={products} today={todayJ()} autoAdd={autoAdd} />
    </div>
  );
}
