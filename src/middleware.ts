import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Root middleware — ทำงานทุก request:
 *   1. รีเฟรช Supabase session (ต่ออายุ token)
 *   2. บังคับ Protected Routes (logic อยู่ใน updateSession)
 */
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * จับทุก path ยกเว้น:
     * - _next/static, _next/image (asset ของ Next)
     * - favicon.ico และไฟล์รูป/ฟอนต์ static ทั่วไป
     * เพื่อไม่ให้ middleware ทำงานกับ asset โดยไม่จำเป็น
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
