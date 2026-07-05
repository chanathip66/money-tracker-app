import Link from "next/link";
import { Plus, Filter, ReceiptText, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TypeBadge } from "@/components/transactions/TypeBadge";
import type { Transaction, TransactionType } from "@/lib/types";

export const metadata = {
  title: "รายการทั้งหมด",
};

type FilterValue = "all" | TransactionType;

/** ปุ่ม filter ประเภท (all / income / expense) แบบ query param */
function FilterTab({
  current,
  value,
  label,
}: {
  current: FilterValue;
  value: FilterValue;
  label: string;
}) {
  const active = current === value;
  const href = value === "all" ? "/transactions" : `/transactions?type=${value}`;
  return (
    <Link
      href={href}
      className={
        active
          ? "rounded-lg bg-brand-600 px-3.5 py-1.5 text-sm font-semibold text-white"
          : "rounded-lg px-3.5 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      }
    >
      {label}
    </Link>
  );
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const filter: FilterValue =
    type === "income" || type === "expense" ? type : "all";

  const supabase = await createClient();

  let query = supabase
    .from("transactions")
    .select("*")
    .order("occurred_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (filter !== "all") {
    query = query.eq("type", filter);
  }

  const { data, error } = await query;
  const transactions = (data ?? []) as Transaction[];

  // สรุปยอดของชุดที่กำลังแสดง
  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + Number(t.amount), 0);

  return (
    <div className="space-y-6">
      {/* หัวข้อ */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">รายการทั้งหมด</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            รายรับ {formatCurrency(totalIncome)} · รายจ่าย{" "}
            {formatCurrency(totalExpense)}
          </p>
        </div>
        <Link
          href="/transactions/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          เพิ่มรายการ
        </Link>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span className="flex items-center gap-1.5 px-2 text-xs font-medium text-slate-400">
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <FilterTab current={filter} value="all" label="ทั้งหมด" />
        <FilterTab current={filter} value="income" label="รายรับ" />
        <FilterTab current={filter} value="expense" label="รายจ่าย" />
      </div>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          โหลดรายการไม่สำเร็จ: {error.message}
        </p>
      )}

      {/* รายการ */}
      {transactions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
            <ReceiptText className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {filter === "all"
              ? "ยังไม่มีรายการ"
              : `ยังไม่มีรายการประเภท${filter === "income" ? "รายรับ" : "รายจ่าย"}`}
          </p>
          <Link
            href="/transactions/new"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            เพิ่มรายการ
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {transactions.map((t) => (
            <li key={t.id}>
              <Link
                href={`/transactions/${t.id}/edit`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm transition hover:border-brand-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-800"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <TypeBadge type={t.type} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate text-sm font-semibold">
                      {t.category}
                      {t.slip_path && (
                        <ReceiptText
                          className="h-3.5 w-3.5 text-slate-400"
                          aria-label="มีสลิปแนบ"
                        />
                      )}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(t.occurred_at)}
                      {t.note ? ` · ${t.note}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={
                      t.type === "income"
                        ? "text-sm font-bold text-emerald-600"
                        : "text-sm font-bold text-rose-600"
                    }
                  >
                    {t.type === "income" ? "+" : "-"}
                    {formatCurrency(Number(t.amount))}
                  </span>
                  <Pencil
                    className="h-4 w-4 text-slate-300 transition group-hover:text-brand-500"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
