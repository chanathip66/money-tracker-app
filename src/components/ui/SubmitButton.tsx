"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SubmitButtonProps {
  children: React.ReactNode;
  className?: string;
  pendingText?: string;
  variant?: "primary" | "danger" | "outline";
  disabled?: boolean;
}

/**
 * ปุ่ม submit ที่ผูกกับ useFormStatus ของฟอร์มแม่โดยอัตโนมัติ
 * แสดง spinner + ล็อกปุ่มระหว่างส่งข้อมูล (Loading State)
 */
export function SubmitButton({
  children,
  className,
  pendingText,
  variant = "primary",
  disabled,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const isDisabled = pending || disabled;

  const variants: Record<NonNullable<SubmitButtonProps["variant"]>, string> = {
    primary: "bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600",
    danger: "bg-rose-600 text-white hover:bg-rose-700 focus-visible:outline-rose-600",
    outline:
      "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-slate-400 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800",
  };

  return (
    <button
      type="submit"
      disabled={isDisabled}
      aria-busy={pending}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        className,
      )}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {pending ? (pendingText ?? "กำลังดำเนินการ...") : children}
    </button>
  );
}
