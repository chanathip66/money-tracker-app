"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/**
 * ดึงข้อความ error ที่อ่านได้จาก AuthError ของ Supabase
 * (property ของ AuthError เป็น non-enumerable — interpolate ตรง ๆ จะได้ "{}")
 */
function readAuthError(error: unknown): string {
  if (error && typeof error === "object") {
    const e = error as {
      message?: string;
      code?: string;
      status?: number;
      name?: string;
    };
    const parts = [e.message, e.code && `code: ${e.code}`, e.status && `status: ${e.status}`]
      .filter(Boolean)
      .join(" · ");
    if (parts) return parts;
  }
  return "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ";
}

/** ตรวจรูปแบบอีเมลแบบง่าย */
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ---------------------------------------------------------------------------
// เข้าสู่ระบบด้วย Email/Password
// ---------------------------------------------------------------------------
export async function loginWithPassword(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (!isValidEmail(email)) fieldErrors.email = "อีเมลไม่ถูกต้อง";
  if (!password) fieldErrors.password = "กรุณากรอกรหัสผ่าน";
  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    console.error("[loginWithPassword] signIn error:", {
      message: error.message,
      code: error.code,
      status: error.status,
    });
    // ข้อความ generic เพื่อไม่บอกใบ้ว่าอีเมลมีในระบบหรือไม่ (กัน user enumeration)
    return {
      success: false,
      message: "อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

// ---------------------------------------------------------------------------
// สมัครสมาชิกด้วย Email/Password
// ---------------------------------------------------------------------------
export async function registerWithPassword(
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (!fullName) fieldErrors.full_name = "กรุณากรอกชื่อ";
  if (!isValidEmail(email)) fieldErrors.email = "อีเมลไม่ถูกต้อง";
  if (password.length < 6) {
    fieldErrors.password = "รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร";
  }
  if (password !== confirmPassword) {
    fieldErrors.confirm_password = "รหัสผ่านยืนยันไม่ตรงกัน";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { success: false, fieldErrors };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${siteUrl()}/auth/callback`,
    },
  });

  if (error) {
    // log เต็ม ๆ ฝั่ง server เพื่อ debug (ดูใน terminal ที่รัน npm run dev)
    console.error("[registerWithPassword] signUp error:", {
      message: error.message,
      code: error.code,
      status: error.status,
      name: error.name,
    });
    return {
      success: false,
      message: `สมัครสมาชิกไม่สำเร็จ: ${readAuthError(error)}`,
    };
  }

  // ถ้าโปรเจกต์เปิด "Confirm email" ผู้ใช้ต้องยืนยันอีเมลก่อน
  const needsConfirmation =
    data.user && data.user.identities && data.user.identities.length === 0;

  if (needsConfirmation) {
    return {
      success: false,
      message: "อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบหรือใช้อีเมลอื่น",
    };
  }

  if (!data.session) {
    return {
      success: true,
      message:
        "สมัครสมาชิกสำเร็จ! เราได้ส่งลิงก์ยืนยันไปที่อีเมลของคุณแล้ว กรุณายืนยันก่อนเข้าสู่ระบบ",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

// ---------------------------------------------------------------------------
// เข้าสู่ระบบด้วย Google OAuth
// ---------------------------------------------------------------------------
export async function loginWithGoogle(): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl()}/auth/callback`,
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });

  if (error || !data.url) {
    return { success: false, message: "เชื่อมต่อ Google ไม่สำเร็จ กรุณาลองใหม่" };
  }

  // ส่งผู้ใช้ไปหน้า consent ของ Google
  redirect(data.url);
}
