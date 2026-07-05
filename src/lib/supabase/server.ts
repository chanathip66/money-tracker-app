import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client สำหรับ Server Components, Server Actions และ Route Handlers.
 * ผูกกับ cookie store ของ request ปัจจุบันเพื่ออ่าน/รีเฟรช session.
 *
 * หมายเหตุ: ต้อง `await` เสมอเพราะ cookies() ใน Next.js เป็น async
 */
export async function createClient() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "ไม่พบค่า NEXT_PUBLIC_SUPABASE_URL หรือ NEXT_PUBLIC_SUPABASE_ANON_KEY — ตรวจสอบไฟล์ .env.local",
    );
  }

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // ถูกเรียกจาก Server Component ที่ set cookie ไม่ได้ —
          // ปลอดภัยที่จะเพิกเฉยเพราะ middleware จะรีเฟรช session ให้อยู่แล้ว
        }
      },
    },
  });
}
