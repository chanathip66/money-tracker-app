import type { Metadata, Viewport } from "next";
import { Kanit } from "next/font/google";
import "./globals.css";

/**
 * ฟอนต์ Kanit จาก Google Fonts ผ่าน next/font (self-hosted อัตโนมัติ,
 * ไม่มี layout shift และไม่มี request ไป Google ตอน runtime)
 */
const kanit = Kanit({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-kanit",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Money Tracker — บันทึกรายรับรายจ่าย",
    template: "%s | Money Tracker",
  },
  description:
    "แอปบันทึกรายรับ-รายจ่ายส่วนบุคคล จัดการเงินง่าย ๆ พร้อมแนบสลิป ปลอดภัยด้วย Supabase",
  applicationName: "Money Tracker",
  authors: [{ name: "Money Tracker" }],
  keywords: ["บันทึกรายรับรายจ่าย", "จัดการเงิน", "money tracker", "budget"],
};

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${kanit.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}
