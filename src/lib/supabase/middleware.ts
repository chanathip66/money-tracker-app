import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "./env";

/** เส้นทางที่เข้าถึงได้โดยไม่ต้องล็อกอิน (public) */
const PUBLIC_PATHS = ["/", "/login", "/register"];

/** prefix ของเส้นทางที่ระบบ auth ใช้งานภายใน (ไม่บังคับ redirect) */
const AUTH_FLOW_PREFIXES = ["/auth", "/api/auth"];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  return AUTH_FLOW_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * รีเฟรช session ของ Supabase ในทุก request และบังคับ Protected Routes.
 *
 * สำคัญมาก: ต้องคืน `supabaseResponse` ตัวเดิม (ที่ถูก set cookie ไว้แล้ว)
 * เพื่อไม่ให้ session หลุด — ห้ามสร้าง NextResponse ใหม่โดยไม่ copy cookie
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // ถ้ายังไม่ตั้งค่า env ให้ปล่อยผ่าน (กัน dev พังตอนยังไม่ได้ตั้งค่า)
  if (!url || !anonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // ต้องเรียก getUser() (ไม่ใช่ getSession()) เพื่อ validate token กับ Supabase
  // อย่าเขียนโค้ดคั่นระหว่าง createServerClient กับ getUser()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // ยังไม่ล็อกอิน + เข้าหน้า protected -> ส่งไป /login
  if (!user && !isPublicPath(pathname)) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("redirectedFrom", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // ล็อกอินแล้ว + พยายามเข้าหน้า login/register -> ส่งไป dashboard
  if (user && (pathname === "/login" || pathname === "/register")) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}
