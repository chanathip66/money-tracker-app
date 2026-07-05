/** ประเภทของรายการเงิน */
export type TransactionType = "income" | "expense";

/** แถวข้อมูลในตาราง public.transactions */
export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string | null;
  slip_path: string | null;
  occurred_at: string; // ISO date (YYYY-MM-DD)
  created_at: string;
  updated_at: string;
}

/** แถวข้อมูลในตาราง public.profiles */
export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

/** ผลลัพธ์มาตรฐานที่ Server Action ส่งกลับให้ฟอร์มฝั่ง client */
export interface ActionResult {
  success: boolean;
  message?: string;
  /** error รายฟิลด์ ใช้แสดงใต้ input */
  fieldErrors?: Record<string, string>;
}

/** ตัวเลือกหมวดหมู่แยกตามประเภท */
export const INCOME_CATEGORIES = [
  "เงินเดือน",
  "โบนัส",
  "รายได้เสริม",
  "ดอกเบี้ย/เงินปันผล",
  "ของขวัญ",
  "อื่นๆ",
] as const;

export const EXPENSE_CATEGORIES = [
  "อาหาร",
  "เดินทาง",
  "ที่พัก/ค่าเช่า",
  "ช้อปปิ้ง",
  "บิล/สาธารณูปโภค",
  "สุขภาพ",
  "บันเทิง",
  "การศึกษา",
  "อื่นๆ",
] as const;

export function categoriesFor(type: TransactionType): readonly string[] {
  return type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}
