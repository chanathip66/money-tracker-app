"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";

/**
 * Error boundary ระดับกลุ่ม protected
 * ดักข้อผิดพลาดที่หลุดจาก Server Component / rendering
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // log ฝั่ง client ไว้ debug (production ควรส่งเข้า error tracking เช่น Sentry)
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="text-xl font-bold">เกิดข้อผิดพลาด</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        ไม่สามารถโหลดข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
      >
        <RotateCw className="h-4 w-4" aria-hidden="true" />
        ลองใหม่
      </button>
    </div>
  );
}
