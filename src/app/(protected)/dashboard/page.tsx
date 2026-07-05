import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import { TypeBadge } from "@/components/transactions/TypeBadge";
import type { Transaction } from "@/lib/types";

export const metadata = {
  title: "แดชบอร์ด",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // user การันตีว่ามีอยู่แล้วจาก layout แต่กัน type narrowing
  if (!user) {
    return null;
  }

  // ดึงรายการทั้งหมดของเดือนปัจจุบันเพื่อสรุปยอด + 5 รายการล่าสุด
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  const [{ data: monthRows, error: monthError }, { data: recentRows }] =
    await Promise.all([
      supabase
        .from("transactions")
        .select("type, amount")
        .gte("occurred_at", monthStart),
      supabase
        .from("transactions")
        .select("*")
        .order("occurred_at", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  const rows = (monthRows ?? []) as Pick<Transaction, "type" | "amount">[];
  const income = rows
    .filter((r) => r.type === "income")
    .reduce((sum, r) => sum + Number(r.amount), 0);
  const expense = rows
    .filter((r) => r.type === "expense")
    .reduce((sum, r) => sum + Number(r.amount), 0);
  const balance = income - expense;

  const recent = (recentRows ?? []) as Transaction[];

  const monthLabel = new Intl.DateTimeFormat("th-TH", {
    month: "long",
    year: "numeric",
  }).format(now);

  return (
    <div className="space-y-8">
      {/* หัวข้อ + ปุ่มเพิ่ม */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">แดชบอร์ด</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            สรุปยอดประจำเดือน {monthLabel}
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

      {monthError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          โหลดข้อมูลสรุปไม่สำเร็จ: {monthError.message}
        </p>
      )}

      {/* การ์ดสรุป */}
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="รายรับ"
          value={income}
          icon={TrendingUp}
          tone="income"
        />
        <SummaryCard
          label="รายจ่าย"
          value={expense}
          icon={TrendingDown}
          tone="expense"
        />
        <SummaryCard
          label="คงเหลือ"
          value={balance}
          icon={Wallet}
          tone="balance"
        />
      </div>

      {/* รายการล่าสุด */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold">รายการล่าสุด</h2>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            ดูทั้งหมด
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              ยังไม่มีรายการ เริ่มบันทึกรายการแรกของคุณได้เลย
            </p>
            <Link
              href="/transactions/new"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่มรายการแรก
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {recent.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/transactions/${t.id}/edit`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center gap-3">
                    <TypeBadge type={t.type} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {t.category}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(t.occurred_at)}
                        {t.note ? ` · ${t.note}` : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={
                      t.type === "income"
                        ? "shrink-0 text-sm font-semibold text-emerald-600"
                        : "shrink-0 text-sm font-semibold text-rose-600"
                    }
                  >
                    {t.type === "income" ? "+" : "-"}
                    {formatCurrency(Number(t.amount))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  tone: "income" | "expense" | "balance";
}) {
  const toneCls = {
    income: "bg-emerald-100 text-emerald-700",
    expense: "bg-rose-100 text-rose-700",
    balance:
      value >= 0 ? "bg-brand-100 text-brand-700" : "bg-amber-100 text-amber-700",
  }[tone];

  const valueCls =
    tone === "income"
      ? "text-emerald-600"
      : tone === "expense"
        ? "text-rose-600"
        : value >= 0
          ? "text-slate-900 dark:text-white"
          : "text-amber-600";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${toneCls}`}
        >
          <Icon className="h-5 w-5" aria-hidden={true} />
        </span>
      </div>
      <p className={`mt-3 text-2xl font-bold ${valueCls}`}>
        {formatCurrency(value)}
      </p>
    </div>
  );
}
