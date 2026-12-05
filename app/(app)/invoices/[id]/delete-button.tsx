"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteInvoice } from "@/app/actions";
import { toFaDigits } from "@/lib/format";
import { IconSpinner, IconTrash } from "@/components/icons";

/** حذف کل صورتحساب؛ عمداً در صفحه‌ی ویرایش است تا اشتباهی لمس نشود */
export function DeleteInvoiceButton({ id, name, rows }: { id: number; name: string; rows: number }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn btn-danger w-full"
      disabled={pending}
      onClick={() => {
        if (!confirm(`صورتحساب «${name}» با ${toFaDigits(rows)} ردیف برای همیشه حذف شود؟`)) return;
        start(async () => {
          await deleteInvoice(id);
          router.replace("/");
          router.refresh();
        });
      }}
    >
      {pending ? <IconSpinner size={20} /> : <IconTrash size={20} />}
      حذف کل صورتحساب
    </button>
  );
}
