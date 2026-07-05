/**
 * อ่านและตรวจสอบค่า env ของ Supabase แบบรวมศูนย์
 *
 * ทำไมต้องมีไฟล์นี้:
 *   - เช็คแค่ "มีค่าไหม" ไม่พอ เพราะค่า placeholder เช่น "your-project-url"
 *     เป็น truthy จะหลุด guard ไป crash ที่ createServerClient
 *   - จึงต้องตรวจว่า URL เป็น http/https จริง และ key ไม่ใช่ค่า placeholder
 */

const PLACEHOLDER_VALUES = new Set([
  "your-project-url",
  "your-anon-key",
  "your-supabase-url",
]);

/** ตรวจว่า url เป็น HTTP/HTTPS ที่ valid จริง */
function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

/**
 * คืนค่า env ถ้าถูกต้องครบถ้วน มิฉะนั้นคืน null
 * (ใช้ใน middleware เพื่อ "ปล่อยผ่าน" อย่างปลอดภัยตอนยังไม่ได้ตั้งค่า)
 */
export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) return null;
  if (PLACEHOLDER_VALUES.has(url) || PLACEHOLDER_VALUES.has(anonKey)) return null;
  if (!isValidHttpUrl(url)) return null;

  return { url, anonKey };
}

/**
 * คืนค่า env หรือ throw error ที่อ่านเข้าใจง่าย
 * (ใช้ในฝั่ง server/client ที่ต้องมีค่าจริงแน่นอนจึงจะทำงานได้)
 */
export function requireSupabaseEnv(): SupabaseEnv {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase ยังไม่ถูกตั้งค่าให้ถูกต้อง — กรุณาตั้งค่า NEXT_PUBLIC_SUPABASE_URL " +
        "(ต้องเป็น URL http/https จริง เช่น https://xxxx.supabase.co) และ " +
        "NEXT_PUBLIC_SUPABASE_ANON_KEY ในไฟล์ .env.local แล้วรีสตาร์ท dev server",
    );
  }
  return env;
}
