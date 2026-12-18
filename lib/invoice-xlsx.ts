import { fmtInvoiceNo, toFaDigits } from "./format";
import { fmtJ } from "./jalali";
import { calcTotals, type FullInvoice } from "./invoice";
import type { InvoiceCompany, PaperSize } from "./invoice-html";
import { buildXlsx, type Cell } from "./xlsx";

const s = (v: string | null | undefined) => (v ?? "").trim();

/** ردیفی که یک متن در سلول اول دارد و تا ستون آخر ادغام می‌شود */
const span = (text: string, cols: number, style: "title" | "bold" | "plain" = "plain"): Cell[] => [
  { v: text, s: style },
  ...Array.from({ length: cols - 1 }, () => null),
];

/** اکسل یک صورتحساب، به همان ترتیب برگه‌ی چاپی؛ تنظیم صفحه با اندازه‌ی کاغذ انتخابی */
export function statementXlsx(inv: FullInvoice, co: InvoiceCompany, size: PaperSize): Uint8Array {
  const COLS = 7;
  const last = "G";
  const t = calcTotals(inv.items, inv.expenseAmount);
  const rows: Cell[][] = [];
  const merges: string[] = [];
  const heights: Record<number, number> = {};
  const full = (text: string, style: "title" | "bold" | "plain" = "plain", height?: number) => {
    const r = rows.length;
    rows.push(span(text, COLS, style));
    merges.push(`A${r + 1}:${last}${r + 1}`);
    if (height) heights[r] = height;
  };

  full(s(co.companyName), "title", 28);
  if (s(co.subtitle)) full(s(co.subtitle), "bold");
  if (s(co.address)) full(s(co.address), "bold");
  const phones = [s(co.phone) && `تلفن: ${toFaDigits(s(co.phone))}`, s(co.mobile) && `همراه: ${toFaDigits(s(co.mobile))}`].filter(Boolean).join("      ");
  if (phones) full(phones, "bold");
  rows.push([]);

  // تاریخ سمت راست، شماره سمت چپ
  const info = rows.length;
  rows.push([{ v: `تاریخ فاکتور: ${fmtJ(inv.date)}`, s: "bold" }, null, null, null, { v: `شماره فاکتور: ${fmtInvoiceNo(inv.year, inv.number)}`, s: "bold" }, null, null]);
  merges.push(`A${info + 1}:C${info + 1}`, `E${info + 1}:G${info + 1}`);
  rows.push([]);

  full(`صورتحساب ${s(inv.customer.name)}`, "title", 26);
  rows.push(["ردیف", "تاریخ فروش", "شماره حواله", "نوع چله", "وزن (کیلوگرم)", "فی", "قیمت کل"].map((v) => ({ v, s: "head" as const })));
  heights[rows.length - 1] = 24;
  inv.items.forEach((it, i) =>
    rows.push([
      { v: i + 1, s: "int" },
      { v: fmtJ(it.date), s: "text" },
      { v: toFaDigits(s(it.havaleNo)), s: "text" },
      { v: toFaDigits(s(it.productName)), s: "text" },
      { v: it.weight, s: "weight" },
      { v: it.fee, s: "money" },
      { v: it.amount, s: "money" },
    ]),
  );

  const total = (label: string, value: number, bold = false) => {
    const r = rows.length;
    rows.push([{ v: label, s: "label" }, ...Array.from({ length: COLS - 2 }, () => ({ v: null, s: "label" as const })), { v: value, s: bold ? "moneyBold" : "money" }]);
    merges.push(`A${r + 1}:F${r + 1}`);
  };
  total("جمع کل صورتحساب", t.subtotal);
  total(s(inv.expenseTitle) || "هزینه", t.expense);
  total("مانده حساب", t.balance, true);

  rows.push([]);
  const sign = rows.length;
  rows.push([{ v: "امضا مشتری", s: "bold" }, null, null, null, { v: "امضا مدیریت", s: "bold" }, null, null]);
  merges.push(`A${sign + 1}:C${sign + 1}`, `E${sign + 1}:G${sign + 1}`);
  heights[sign] = 56; // جای امضا
  if (s(co.managerName)) {
    const m = rows.length;
    rows.push([null, null, null, null, { v: s(co.managerName), s: "bold" }, null, null]);
    merges.push(`E${m + 1}:G${m + 1}`);
  }
  if (s(co.footerNote)) {
    rows.push([]);
    full(s(co.footerNote), "plain");
  }

  return buildXlsx({ name: "صورتحساب", widths: [7, 14, 14, 24, 15, 15, 19], rows, merges, heights, paper: size });
}

export type ListRow = { year: number; number: number; date: Date; customer: string; items: number; subtotal: number; expense: number };

/** اکسل فهرست صورتحساب‌ها: یک سطر برای هر صورتحساب و جمع کل در انتها */
export function listXlsx(list: ListRow[], size: PaperSize): Uint8Array {
  const rows: Cell[][] = [];
  rows.push([{ v: "فهرست صورتحساب‌ها", s: "title" }, null, null, null, null, null, null]);
  rows.push([]);
  rows.push(["شماره صورتحساب", "مشتری", "تاریخ", "تعداد ردیف", "جمع کل (ریال)", "هزینه (ریال)", "مانده حساب (ریال)"].map((v) => ({ v, s: "head" as const })));
  let sub = 0;
  let exp = 0;
  for (const r of list) {
    sub += r.subtotal;
    exp += r.expense;
    rows.push([
      { v: fmtInvoiceNo(r.year, r.number), s: "text" },
      { v: r.customer, s: "text" },
      { v: fmtJ(r.date), s: "text" },
      { v: r.items, s: "int" },
      { v: r.subtotal, s: "money" },
      { v: r.expense, s: "money" },
      { v: r.subtotal + r.expense, s: "money" },
    ]);
  }
  rows.push([{ v: "جمع", s: "label" }, { v: null, s: "label" }, { v: null, s: "label" }, { v: null, s: "label" }, { v: sub, s: "moneyBold" }, { v: exp, s: "moneyBold" }, { v: sub + exp, s: "moneyBold" }]);
  const merges = ["A1:G1", `A${rows.length}:D${rows.length}`];
  return buildXlsx({ name: "صورتحساب‌ها", widths: [17, 26, 14, 12, 19, 17, 20], rows, merges, heights: { 0: 28, 2: 24 }, paper: size });
}
