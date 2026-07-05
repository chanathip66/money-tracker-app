/** จัดรูปแบบจำนวนเงินเป็นสกุลบาท (THB) */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** จัดรูปแบบวันที่ (YYYY-MM-DD หรือ ISO) เป็นวันที่ไทยอ่านง่าย */
export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

/** คืนวันที่วันนี้ในรูปแบบ YYYY-MM-DD (ตาม local time) สำหรับ default ของ input[type=date] */
export function todayISO(): string {
  const now = new Date();
  const tzOffset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - tzOffset).toISOString().slice(0, 10);
}

/** รวม className แบบง่าย (กรอง falsy ออก) */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** นามสกุลไฟล์ที่อนุญาตให้อัปโหลดเป็นสลิป */
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
];

/** ขนาดไฟล์สูงสุด 5 MB (ต้องตรงกับ file_size_limit ของ bucket) */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/** ดึงนามสกุลไฟล์จากชื่อ/ชนิดไฟล์ (ใช้ตั้งชื่อไฟล์ตอนอัปโหลด) */
export function fileExtension(file: File): string {
  const fromName = file.name.includes(".")
    ? file.name.split(".").pop()?.toLowerCase()
    : undefined;
  if (fromName) return fromName;
  const map: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/heic": "heic",
  };
  return map[file.type] ?? "jpg";
}
