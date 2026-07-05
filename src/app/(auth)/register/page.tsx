"use client";

import { useActionState } from "react";
import Link from "next/link";
import { User, Mail, Lock } from "lucide-react";
import { registerWithPassword } from "@/lib/actions/auth";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClass } from "@/components/ui/Field";
import type { ActionResult } from "@/lib/types";

const initialState: ActionResult = { success: false };

export default function RegisterPage() {
  const [state, formAction] = useActionState(
    registerWithPassword,
    initialState,
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-2xl font-bold">สร้างบัญชีใหม่</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          เริ่มต้นบันทึกรายรับ-รายจ่ายฟรีวันนี้
        </p>
      </div>

      <GoogleButton />

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        <span className="text-xs text-slate-400">หรือ</span>
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
      </div>

      {state.message && (
        <Alert variant={state.success ? "success" : "error"}>
          {state.message}
        </Alert>
      )}

      <form action={formAction} className="space-y-4" noValidate>
        <Field
          label="ชื่อ-นามสกุล"
          htmlFor="full_name"
          required
          error={state.fieldErrors?.full_name}
        >
          <div className="relative">
            <User
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="full_name"
              name="full_name"
              type="text"
              autoComplete="name"
              required
              placeholder="สมชาย ใจดี"
              aria-invalid={!!state.fieldErrors?.full_name}
              className={`${inputClass} pl-10`}
            />
          </div>
        </Field>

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
          hint="อย่างน้อย 6 ตัวอักษร"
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
              autoComplete="new-password"
              required
              minLength={6}
              placeholder="••••••••"
              aria-invalid={!!state.fieldErrors?.password}
              className={`${inputClass} pl-10`}
            />
          </div>
        </Field>

        <Field
          label="ยืนยันรหัสผ่าน"
          htmlFor="confirm_password"
          required
          error={state.fieldErrors?.confirm_password}
        >
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              placeholder="••••••••"
              aria-invalid={!!state.fieldErrors?.confirm_password}
              className={`${inputClass} pl-10`}
            />
          </div>
        </Field>

        <SubmitButton className="w-full" pendingText="กำลังสมัครสมาชิก...">
          สมัครสมาชิก
        </SubmitButton>
      </form>

      <p className="text-center text-sm text-slate-500 dark:text-slate-400">
        มีบัญชีอยู่แล้ว?{" "}
        <Link
          href="/login"
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          เข้าสู่ระบบ
        </Link>
      </p>
    </div>
  );
}
