import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * ออกจากระบบ — ใช้ POST เพื่อป้องกัน CSRF/prefetch โดยไม่ตั้งใจ
 * เคลียร์ session ที่ฝั่ง Supabase + ลบ cookie แล้ว redirect ไปหน้า login
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    await supabase.auth.signOut();
  }

  return NextResponse.redirect(new URL("/login", request.url), {
    status: 303, // เปลี่ยน method จาก POST -> GET หลัง redirect
  });
}
