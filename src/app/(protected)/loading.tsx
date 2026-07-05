import { Loader2 } from "lucide-react";

/** Loading UI ระดับกลุ่ม protected — แสดงระหว่าง Server Component กำลังดึงข้อมูล */
export default function Loading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-slate-400">
      <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
      <p className="text-sm font-medium">กำลังโหลด...</p>
    </div>
  );
}
