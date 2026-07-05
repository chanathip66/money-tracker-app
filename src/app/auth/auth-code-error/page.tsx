import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export const metadata = {
  title: "เข้าสู่ระบบไม่สำเร็จ",
};

/**
 * หน้าแสดงเมื่อ callback แลก code ไม่สำเร็จ
 * (ลิงก์หมดอายุ, ผู้ใช้ยกเลิก, หรือ config ผิด)
 */
export default async function AuthCodeErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-bold">เข้าสู่ระบบไม่สำเร็จ</h1>
      <p className="mt-3 max-w-md text-sm text-slate-600 dark:text-slate-400">
        ลิงก์ยืนยันอาจหมดอายุหรือถูกใช้ไปแล้ว กรุณาลองเข้าสู่ระบบอีกครั้ง
      </p>
      {reason && (
        <p className="mt-2 max-w-md rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800">
          รายละเอียด: {reason}
        </p>
      )}
      <div className="mt-8 flex gap-3">
        <Link
          href="/login"
          className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          กลับไปหน้าเข้าสู่ระบบ
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          หน้าแรก
        </Link>
      </div>
    </div>
  );
}
