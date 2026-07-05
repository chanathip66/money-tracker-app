import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client สำหรับใช้ใน Client Components (browser).
 * อ่าน env แบบ NEXT_PUBLIC_* ซึ่ง bundle ไปฝั่ง client ได้อย่างปลอดภัย
 * เพราะทุกการเข้าถึงข้อมูลถูกป้องกันด้วย Row Level Security อีกชั้น
 */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "ไม่พบค่า NEXT_PUBLIC_SUPABASE_URL หรือ NEXT_PUBLIC_SUPABASE_ANON_KEY — ตรวจสอบไฟล์ .env.local",
    );
  }

  return createBrowserClient(url, anonKey);
}
