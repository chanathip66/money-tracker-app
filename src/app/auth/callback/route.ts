import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * OAuth / Email-confirmation callback
 * Supabase ส่งผู้ใช้กลับมาที่นี่พร้อม ?code=... หลังยืนยันตัวตน
 * เราแลก code เป็น session (set cookie) แล้ว redirect ไปหน้าปลายทาง
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  // ปลายทางหลัง login (ป้องกัน open-redirect: อนุญาตเฉพาะ path ภายใน)
  const rawNext = searchParams.get("next") ?? "/dashboard";
  const next = rawNext.startsWith("/") ? rawNext : "/dashboard";

  // กรณี provider ส่ง error กลับมา (เช่น ผู้ใช้กด cancel)
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");
  if (error) {
    const url = new URL("/auth/auth-code-error", origin);
    url.searchParams.set("reason", errorDescription ?? error);
    return NextResponse.redirect(url);
  }

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (!exchangeError) {
      // รองrับ deploy หลัง proxy / load balancer
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${next}`);
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}`);
      } else {
        return NextResponse.redirect(`${origin}${next}`);
      }
    }
  }

  // แลก code ไม่สำเร็จ หรือไม่มี code
  return NextResponse.redirect(new URL("/auth/auth-code-error", origin));
}
