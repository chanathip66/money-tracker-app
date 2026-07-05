import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout/Navbar";

/**
 * Layout ของกลุ่มหน้าที่ต้องล็อกอิน (protected)
 * - ตรวจ auth ซ้ำที่ระดับ layout (defense-in-depth คู่กับ middleware)
 * - ดึงโปรไฟล์มาแสดงบน Navbar
 */
export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", user.id)
    .single();

  const displayName =
    profile?.full_name?.trim() ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "ผู้ใช้";

  const avatarUrl =
    profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Navbar displayName={displayName} avatarUrl={avatarUrl} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
