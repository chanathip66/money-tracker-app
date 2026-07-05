import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Wallet,
  ShieldCheck,
  ReceiptText,
  PieChart,
  ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";

/**
 * Landing page (Server Component)
 * - ถ้าผู้ใช้ล็อกอินอยู่แล้ว ส่งตรงไป /dashboard
 */
export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  const features = [
    {
      icon: ReceiptText,
      title: "บันทึกง่าย แนบสลิปได้",
      desc: "เพิ่มรายรับ-รายจ่ายพร้อมแนบรูปสลิปเก็บไว้เป็นหลักฐานได้ทันที",
    },
    {
      icon: PieChart,
      title: "สรุปยอดชัดเจน",
      desc: "เห็นยอดรายรับ รายจ่าย และคงเหลือแบบเรียลไทม์บนแดชบอร์ด",
    },
    {
      icon: ShieldCheck,
      title: "ปลอดภัยระดับ Production",
      desc: "ข้อมูลของคุณถูกปกป้องด้วย Row Level Security ผู้อื่นเข้าถึงไม่ได้",
    },
  ];

  return (
    <main className="flex flex-1 flex-col">
      {/* Header */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold">Money Tracker</span>
        </div>
        <nav className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:text-brand-700 dark:text-slate-300"
          >
            เข้าสู่ระบบ
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            เริ่มใช้งานฟรี
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-100 px-4 py-1.5 text-sm font-medium text-brand-700">
          <Wallet className="h-4 w-4" aria-hidden="true" />
          จัดการเงินส่วนตัวให้อยู่หมัด
        </span>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">
          บันทึกรายรับ-รายจ่าย
          <span className="text-brand-600"> ง่ายในไม่กี่วินาที</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-slate-600 dark:text-slate-300">
          รู้ทุกบาททุกสตางค์ที่เข้า-ออก แนบสลิปเก็บหลักฐาน
          และดูสรุปยอดคงเหลือได้ทุกที่ทุกเวลา
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-base font-semibold text-white shadow-md transition hover:bg-brand-700"
          >
            สมัครใช้งานฟรี
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800"
          >
            ฉันมีบัญชีอยู่แล้ว
          </Link>
        </div>

        {/* Features */}
        <div className="mt-20 grid w-full gap-6 sm:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                <f.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500 dark:border-slate-800">
        © {new Date().getFullYear()} Money Tracker · สร้างด้วย Next.js + Supabase
      </footer>
    </main>
  );
}
