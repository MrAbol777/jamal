import type { Prisma } from "@prisma/client";
import { toEnDigits } from "./format";

/** شرط جستجو: نام مشتری، شماره صورتحساب (مثلاً ۱۴۰۵۰۰۰۱ یا فقط ۱) یا شماره حواله یکی از ردیف‌ها */
export function searchWhere(rawQ: string): Prisma.InvoiceWhereInput | undefined {
  if (!rawQ) return undefined;
  const q = toEnDigits(rawQ).trim();
  const or: Prisma.InvoiceWhereInput[] = [{ customer: { name: { contains: rawQ, mode: "insensitive" } } }];
  if (/^\d+$/.test(q)) {
    if (q.length > 4) or.push({ year: Number(q.slice(0, 4)), number: Number(q.slice(4)) });
    else or.push({ number: Number(q) });
    or.push({ items: { some: { havaleNo: q } } });
  }
  return { OR: or };
}
