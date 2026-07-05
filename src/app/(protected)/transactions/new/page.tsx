import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createTransaction } from "@/lib/actions/transactions";
import { TransactionForm } from "@/components/transactions/TransactionForm";

export const metadata = {
  title: "เพิ่มรายการ",
};

/** หน้าเพิ่มรายการใหม่ — form เป็น Client Component, action เป็น Server Action */
export default function NewTransactionPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <Link
          href="/transactions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-brand-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          กลับไปหน้ารายการ
        </Link>
        <h1 className="mt-2 text-2xl font-bold">เพิ่มรายการใหม่</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          บันทึกรายรับหรือรายจ่าย พร้อมแนบสลิปได้
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <TransactionForm action={createTransaction} submitLabel="บันทึกรายการ" />
      </div>
    </div>
  );
}
