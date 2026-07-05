"use client";

import { useActionState, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ImagePlus, Trash2, X } from "lucide-react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Alert } from "@/components/ui/Alert";
import { Field, inputClass } from "@/components/ui/Field";
import {
  categoriesFor,
  type ActionResult,
  type Transaction,
  type TransactionType,
} from "@/lib/types";
import {
  todayISO,
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
} from "@/lib/utils";

type FormAction = (
  prevState: ActionResult,
  formData: FormData,
) => Promise<ActionResult>;

interface TransactionFormProps {
  action: FormAction;
  /** ค่าเริ่มต้น (โหมดแก้ไข) — ถ้าไม่ส่ง = โหมดสร้างใหม่ */
  initial?: Transaction;
  /** signed url ของสลิปเดิม (โหมดแก้ไขที่มีสลิป) */
  existingSlipUrl?: string | null;
  submitLabel: string;
}

const initialState: ActionResult = { success: false };

export function TransactionForm({
  action,
  initial,
  existingSlipUrl,
  submitLabel,
}: TransactionFormProps) {
  const [state, formAction] = useActionState(action, initialState);

  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [removeSlip, setRemoveSlip] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEdit = Boolean(initial);
  const categories = categoriesFor(type);
  // แสดงสลิปเดิมเมื่อ: อยู่โหมดแก้ไข + มีสลิป + ยังไม่กดลบ + ยังไม่เลือกไฟล์ใหม่
  const showExisting =
    isEdit && existingSlipUrl && !removeSlip && !previewUrl;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFileError("รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, WEBP, HEIC)");
      e.target.value = "";
      setPreviewUrl(null);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFileError("ไฟล์รูปต้องมีขนาดไม่เกิน 5 MB");
      e.target.value = "";
      setPreviewUrl(null);
      return;
    }
    setRemoveSlip(false);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function clearNewFile() {
    if (fileInputRef.current) fileInputRef.current.value = "";
    setPreviewUrl(null);
    setFileError(null);
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {isEdit && <input type="hidden" name="id" value={initial!.id} />}
      {/* ส่งสถานะการลบสลิปเดิมไปให้ server action */}
      <input
        type="hidden"
        name="remove_slip"
        value={removeSlip ? "true" : "false"}
      />

      {state.message && !state.success && (
        <Alert variant="error">{state.message}</Alert>
      )}

      {/* เลือกประเภท (รายรับ / รายจ่าย) */}
      <div>
        <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
          ประเภท<span className="ml-0.5 text-rose-500">*</span>
        </span>
        <div className="grid grid-cols-2 gap-2">
          <TypeToggle
            active={type === "expense"}
            onClick={() => setType("expense")}
            label="รายจ่าย"
            tone="expense"
          />
          <TypeToggle
            active={type === "income"}
            onClick={() => setType("income")}
            label="รายรับ"
            tone="income"
          />
        </div>
        {/* ค่าจริงที่ส่งไป server */}
        <input type="hidden" name="type" value={type} />
      </div>

      {/* จำนวนเงิน */}
      <Field
        label="จำนวนเงิน (บาท)"
        htmlFor="amount"
        required
        error={state.fieldErrors?.amount}
      >
        <input
          id="amount"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          required
          defaultValue={initial ? String(initial.amount) : ""}
          placeholder="0.00"
          aria-invalid={!!state.fieldErrors?.amount}
          className={inputClass}
        />
      </Field>

      {/* หมวดหมู่ */}
      <Field
        label="หมวดหมู่"
        htmlFor="category"
        required
        error={state.fieldErrors?.category}
      >
        <select
          id="category"
          name="category"
          required
          defaultValue={initial?.category ?? categories[0]}
          className={inputClass}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Field>

      {/* วันที่ */}
      <Field
        label="วันที่"
        htmlFor="occurred_at"
        required
        error={state.fieldErrors?.occurred_at}
      >
        <input
          id="occurred_at"
          name="occurred_at"
          type="date"
          required
          max={todayISO()}
          defaultValue={initial?.occurred_at ?? todayISO()}
          aria-invalid={!!state.fieldErrors?.occurred_at}
          className={inputClass}
        />
      </Field>

      {/* บันทึกช่วยจำ */}
      <Field
        label="บันทึกช่วยจำ"
        htmlFor="note"
        error={state.fieldErrors?.note}
        hint="ไม่บังคับ · สูงสุด 500 ตัวอักษร"
      >
        <textarea
          id="note"
          name="note"
          rows={2}
          maxLength={500}
          defaultValue={initial?.note ?? ""}
          placeholder="เช่น ค่ากาแฟกับเพื่อน"
          className={`${inputClass} resize-none`}
        />
      </Field>

      {/* อัปโหลดสลิป */}
      <div className="space-y-2">
        <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          สลิป/หลักฐาน (รูปภาพ)
        </span>

        {/* preview ไฟล์ใหม่ */}
        {previewUrl && (
          <div className="relative w-fit">
            {/* ใช้ img สำหรับ blob preview (next/image ไม่รองรับ blob url ตรง ๆ) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="ตัวอย่างสลิปที่เลือก"
              className="max-h-56 rounded-xl border border-slate-200 object-contain dark:border-slate-700"
            />
            <button
              type="button"
              onClick={clearNewFile}
              className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-rose-600 text-white shadow-md transition hover:bg-rose-700"
              aria-label="ลบรูปที่เลือก"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* สลิปเดิม (โหมดแก้ไข) */}
        {showExisting && (
          <div className="relative w-fit">
            <Image
              src={existingSlipUrl}
              alt="สลิปที่แนบไว้"
              width={280}
              height={280}
              unoptimized
              className="max-h-56 w-auto rounded-xl border border-slate-200 object-contain dark:border-slate-700"
            />
            <button
              type="button"
              onClick={() => setRemoveSlip(true)}
              className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-rose-600 text-white shadow-md transition hover:bg-rose-700"
              aria-label="ลบสลิปเดิม"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* แจ้งเตือนว่าจะลบสลิปเดิม */}
        {isEdit && removeSlip && existingSlipUrl && !previewUrl && (
          <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
            <span>สลิปเดิมจะถูกลบเมื่อบันทึก</span>
            <button
              type="button"
              onClick={() => setRemoveSlip(false)}
              className="font-semibold underline"
            >
              ยกเลิก
            </button>
          </div>
        )}

        {/* ปุ่มเลือกไฟล์ */}
        <label
          htmlFor="slip"
          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm font-medium text-slate-600 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ImagePlus className="h-5 w-5" aria-hidden="true" />
          {previewUrl || showExisting ? "เลือกรูปใหม่" : "เลือกรูปสลิป"}
        </label>
        <input
          ref={fileInputRef}
          id="slip"
          name="slip"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/heic"
          onChange={handleFileChange}
          className="sr-only"
        />
        {fileError ? (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {fileError}
          </p>
        ) : state.fieldErrors?.slip ? (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {state.fieldErrors.slip}
          </p>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            รองรับ JPG, PNG, WEBP, HEIC · ไม่เกิน 5 MB
          </p>
        )}
      </div>

      {/* ปุ่มบันทึก / ยกเลิก */}
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Link
          href="/transactions"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          ยกเลิก
        </Link>
        <SubmitButton
          disabled={!!fileError}
          pendingText="กำลังบันทึก..."
          className="sm:min-w-40"
        >
          {submitLabel}
        </SubmitButton>
      </div>
    </form>
  );
}

function TypeToggle({
  active,
  onClick,
  label,
  tone,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  tone: "income" | "expense";
}) {
  const activeCls =
    tone === "income"
      ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
      : "border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40";
  const idleCls =
    "border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
        active ? activeCls : idleCls
      }`}
    >
      {label}
    </button>
  );
}
