import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  updateTransaction,
  getSlipSignedUrl,
} from "@/lib/actions/transactions";
import { TransactionForm } from "@/components/transactions/TransactionForm";
import { DeleteTransactionButton } from "@/components/transactions/DeleteTransactionButton";
import type { Transaction } from "@/lib/types";

export const metadata = {
  title: "แก้ไขรายการ",
};

/**
 * หน้าแก้ไขรายการ (Server Component)
 * - โหลดข้อมูลรายการ (RLS การันตีว่าเป็นของ user เอง)
 * - สร้าง signed url ของสลิปเดิม (ถ้ามี)
 * - ส่งเข้า TransactionForm (Client) พร้อม action = updateTransaction
 */
export default async function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    notFound();
  }

  const transaction = data as Transaction;
  const slipUrl = transaction.slip_path
    ? await getSlipSignedUrl(transaction.slip_path)
    : null;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-brand-600 dark:text-slate-400"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            กลับไปหน้ารายการ
          </Link>
          <h1 className="mt-2 text-2xl font-bold">แก้ไขรายการ</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            ปรับปรุงรายละเอียดหรือลบรายการนี้
          </p>
        </div>
        <DeleteTransactionButton id={transaction.id} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <TransactionForm
          action={updateTransaction}
          initial={transaction}
          existingSlipUrl={slipUrl}
          submitLabel="บันทึกการแก้ไข"
        />
      </div>
    </div>
  );
}
