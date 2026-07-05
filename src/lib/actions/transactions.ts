"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  fileExtension,
} from "@/lib/utils";
import type { ActionResult, TransactionType } from "@/lib/types";

const BUCKET = "slips";

/** ตรวจสอบและแปลงค่าจาก FormData -> โครงสร้างที่ปลอดภัยสำหรับ insert/update */
function parseTransactionForm(formData: FormData): {
  data?: {
    type: TransactionType;
    amount: number;
    category: string;
    note: string | null;
    occurred_at: string;
  };
  fieldErrors?: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};

  const type = String(formData.get("type") ?? "");
  if (type !== "income" && type !== "expense") {
    fieldErrors.type = "กรุณาเลือกประเภทรายการ";
  }

  const rawAmount = String(formData.get("amount") ?? "").trim();
  const amount = Number(rawAmount);
  if (!rawAmount || Number.isNaN(amount) || amount <= 0) {
    fieldErrors.amount = "กรุณากรอกจำนวนเงินให้ถูกต้อง (มากกว่า 0)";
  } else if (amount > 1_000_000_000) {
    fieldErrors.amount = "จำนวนเงินสูงเกินไป";
  }

  const category = String(formData.get("category") ?? "").trim() || "อื่นๆ";
  if (category.length > 100) {
    fieldErrors.category = "ชื่อหมวดหมู่ยาวเกินไป";
  }

  const noteRaw = String(formData.get("note") ?? "").trim();
  if (noteRaw.length > 500) {
    fieldErrors.note = "บันทึกช่วยจำต้องไม่เกิน 500 ตัวอักษร";
  }
  const note = noteRaw.length > 0 ? noteRaw : null;

  const occurredAt = String(formData.get("occurred_at") ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(occurredAt)) {
    fieldErrors.occurred_at = "กรุณาเลือกวันที่ให้ถูกต้อง";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  return {
    data: {
      type: type as TransactionType,
      amount: Math.round(amount * 100) / 100,
      category,
      note,
      occurred_at: occurredAt,
    },
  };
}

/** ตรวจไฟล์สลิปฝั่ง server (กันเลี่ยงการตรวจฝั่ง client) */
function validateSlip(file: File | null): { error?: string } {
  if (!file || file.size === 0) return {}; // ไม่แนบไฟล์ = ผ่าน (optional)
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { error: "รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, WEBP, HEIC)" };
  }
  if (file.size > MAX_FILE_SIZE) {
    return { error: "ไฟล์รูปต้องมีขนาดไม่เกิน 5 MB" };
  }
  return {};
}

/** อัปโหลดสลิปไปยัง Storage แล้วคืน path (รูปแบบ {userId}/{uuid}.{ext}) */
async function uploadSlip(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  file: File,
): Promise<{ path?: string; error?: string }> {
  const ext = fileExtension(file);
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    return { error: `อัปโหลดสลิปไม่สำเร็จ: ${error.message}` };
  }
  return { path };
}

/** ลบไฟล์สลิปออกจาก Storage (ไม่ throw ถ้าลบไม่ได้ เพื่อไม่ให้ขวางงานหลัก) */
async function removeSlip(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string | null | undefined,
): Promise<void> {
  if (!path) return;
  await supabase.storage.from(BUCKET).remove([path]);
}

// ---------------------------------------------------------------------------
// CREATE
// ---------------------------------------------------------------------------
export async function createTransaction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, message: "กรุณาเข้าสู่ระบบก่อน" };
  }

  const parsed = parseTransactionForm(formData);
  if (parsed.fieldErrors) {
    return { success: false, fieldErrors: parsed.fieldErrors };
  }

  const slip = formData.get("slip");
  const file = slip instanceof File ? slip : null;
  const slipCheck = validateSlip(file);
  if (slipCheck.error) {
    return { success: false, fieldErrors: { slip: slipCheck.error } };
  }

  let slipPath: string | null = null;
  if (file && file.size > 0) {
    const uploaded = await uploadSlip(supabase, user.id, file);
    if (uploaded.error) {
      return { success: false, message: uploaded.error };
    }
    slipPath = uploaded.path ?? null;
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    ...parsed.data!,
    slip_path: slipPath,
  });

  if (error) {
    // ถ้า insert พลาด ต้องลบไฟล์ที่เพิ่งอัปโหลดทิ้ง กัน orphan file
    await removeSlip(supabase, slipPath);
    return { success: false, message: `บันทึกไม่สำเร็จ: ${error.message}` };
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  redirect("/transactions");
}

// ---------------------------------------------------------------------------
// UPDATE
// ---------------------------------------------------------------------------
export async function updateTransaction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, message: "กรุณาเข้าสู่ระบบก่อน" };
  }

  const id = String(formData.get("id") ?? "");
  if (!id) {
    return { success: false, message: "ไม่พบรายการที่ต้องการแก้ไข" };
  }

  const parsed = parseTransactionForm(formData);
  if (parsed.fieldErrors) {
    return { success: false, fieldErrors: parsed.fieldErrors };
  }

  // ดึงรายการเดิม (RLS การันตีว่าเป็นของ user คนนี้เท่านั้น)
  const { data: existing, error: fetchError } = await supabase
    .from("transactions")
    .select("id, slip_path")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    return { success: false, message: "ไม่พบรายการ หรือคุณไม่มีสิทธิ์แก้ไข" };
  }

  const slip = formData.get("slip");
  const file = slip instanceof File ? slip : null;
  const removeCurrentSlip = formData.get("remove_slip") === "true";

  const slipCheck = validateSlip(file);
  if (slipCheck.error) {
    return { success: false, fieldErrors: { slip: slipCheck.error } };
  }

  let slipPath: string | null = existing.slip_path;
  let oldPathToDelete: string | null = null;

  if (file && file.size > 0) {
    // อัปโหลดไฟล์ใหม่ -> ค่อยลบไฟล์เก่าหลัง update สำเร็จ
    const uploaded = await uploadSlip(supabase, user.id, file);
    if (uploaded.error) {
      return { success: false, message: uploaded.error };
    }
    oldPathToDelete = existing.slip_path;
    slipPath = uploaded.path ?? null;
  } else if (removeCurrentSlip) {
    oldPathToDelete = existing.slip_path;
    slipPath = null;
  }

  const { error } = await supabase
    .from("transactions")
    .update({ ...parsed.data!, slip_path: slipPath })
    .eq("id", id);

  if (error) {
    // update พลาด: ถ้าเพิ่งอัปโหลดไฟล์ใหม่ ให้ลบทิ้งกัน orphan
    if (file && slipPath) await removeSlip(supabase, slipPath);
    return { success: false, message: `แก้ไขไม่สำเร็จ: ${error.message}` };
  }

  // update สำเร็จแล้วค่อยลบไฟล์เก่า
  await removeSlip(supabase, oldPathToDelete);

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  redirect("/transactions");
}

// ---------------------------------------------------------------------------
// DELETE
// ---------------------------------------------------------------------------
export async function deleteTransaction(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, message: "กรุณาเข้าสู่ระบบก่อน" };
  }

  const id = String(formData.get("id") ?? "");
  if (!id) {
    return { success: false, message: "ไม่พบรายการที่ต้องการลบ" };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("transactions")
    .select("id, slip_path")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    return { success: false, message: "ไม่พบรายการ หรือคุณไม่มีสิทธิ์ลบ" };
  }

  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) {
    return { success: false, message: `ลบไม่สำเร็จ: ${error.message}` };
  }

  // ลบไฟล์สลิปที่ผูกกับรายการนี้
  await removeSlip(supabase, existing.slip_path);

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  return { success: true, message: "ลบรายการเรียบร้อยแล้ว" };
}

// ---------------------------------------------------------------------------
// Signed URL — สร้างลิงก์ชั่วคราวสำหรับดูรูปสลิป (bucket เป็น private)
// ---------------------------------------------------------------------------
export async function getSlipSignedUrl(
  slipPath: string,
): Promise<string | null> {
  if (!slipPath) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(slipPath, 60 * 60); // อายุ 1 ชั่วโมง
  if (error) return null;
  return data.signedUrl;
}
