import Link from "next/link";
import { redirect } from "next/navigation";
import { Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

/**
 * Layout ของกลุ่มหน้า auth (login/register)
 * - ถ้า user ล็อกอินอยู่แล้ว ส่งไป /dashboard (กันเข้าหน้า login ซ้ำ)
 * - ครอบด้วยการ์ดกลางจอ ใช้ร่วมกันทั้ง login/register
 */
export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
          <Wallet className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-xl font-semibold">Money Tracker</span>
      </Link>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {children}
      </div>

      <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
        การใช้งานถือว่ายอมรับเงื่อนไขการให้บริการและนโยบายความเป็นส่วนตัว
      </p>
    </div>
  );
}
