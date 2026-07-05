"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Mail, Lock } from "lucide-react";
import { loginWithPassword } from "@/lib/actions/auth";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClass } from "@/components/ui/Field";
import type { ActionResult } from "@/lib/types";

const initialState: ActionResult = { success: false };

export default function LoginPage() {
  const [state, formAction] = useActionState(loginWithPassword, initialState);

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">ยินดีต้อนรับกลับ</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          เข้าสู่ระบบเพื่อจัดการรายรับ-รายจ่ายของคุณ
        </p>
      </div>

      <GoogleButton />

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        <span className="text-xs text-slate-400">หรือ</span>
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
      </div>

      {state.message && !state.success && (
        <Alert variant="error">{state.message}</Alert>
      )}

      <form action={formAction} className="space-y-4" noValidate>
        <Field
          label="อีเมล"
          htmlFor="email"
          required
          error={state.fieldErrors?.email}
        >
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              aria-invalid={!!state.fieldErrors?.email}
              className={`${inputClass} pl-10`}
            />
          </div>
        </Field>

        <Field
          label="รหัสผ่าน"
          htmlFor="password"
          required
          error={state.fieldErrors?.password}
        >
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              aria-invalid={!!state.fieldErrors?.password}
              className={`${inputClass} pl-10`}
            />
          </div>
        </Field>

        <SubmitButton className="w-full" pendingText="กำลังเข้าสู่ระบบ...">
          เข้าสู่ระบบ
        </SubmitButton>
      </form>

      <p className="text-center text-sm text-slate-500 dark:text-slate-400">
        ยังไม่มีบัญชี?{" "}
        <Link
          href="/register"
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          สมัครสมาชิก
        </Link>
      </p>
    </div>
  );
}
