import Link from "next/link";
import { SearchX } from "lucide-react";

/** แสดงเมื่อไม่พบรายการที่ต้องการแก้ไข (หรือไม่ใช่ของ user คนนี้) */
export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
        <SearchX className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="text-xl font-bold">ไม่พบรายการ</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        รายการที่คุณต้องการอาจถูกลบไปแล้ว หรือคุณไม่มีสิทธิ์เข้าถึง
      </p>
      <Link
        href="/transactions"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
      >
        กลับไปหน้ารายการ
      </Link>
    </div>
  );
}
