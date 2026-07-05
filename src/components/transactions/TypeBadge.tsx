import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { TransactionType } from "@/lib/types";

/** ไอคอนวงกลมบอกประเภท: รายรับ (เขียว ลูกศรเข้า) / รายจ่าย (แดง ลูกศรออก) */
export function TypeBadge({ type }: { type: TransactionType }) {
  if (type === "income") {
    return (
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"
        title="รายรับ"
      >
        <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">รายรับ</span>
      </span>
    );
  }
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600"
      title="รายจ่าย"
    >
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">รายจ่าย</span>
    </span>
  );
}
