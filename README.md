# 💰 Money Tracker App

แอปบันทึกรายรับ-รายจ่ายส่วนบุคคล พร้อมแนบสลิป — สร้างด้วย **Next.js 16 (App Router)**, **TypeScript (strict)**, **Tailwind CSS v4** และ **Supabase** (Auth + Database + Storage)

---

## ✨ ฟีเจอร์

- 🔐 ระบบสมาชิก 2 รูปแบบ: **Email/Password** และ **Google OAuth**
- 🛡️ Protected Routes ผ่าน Middleware + Row Level Security (RLS)
- 📊 แดชบอร์ดสรุปยอดรายรับ / รายจ่าย / คงเหลือ ประจำเดือน
- 📝 CRUD รายการรายรับ-รายจ่าย (สร้าง / อ่าน / แก้ไข / ลบ)
- 🧾 อัปโหลด/แก้ไข/ลบ **สลิป** ไปยัง Supabase Storage (private bucket + signed URL)
- 🎨 UI ภาษาไทย ฟอนต์ Kanit, responsive, รองรับ dark mode ตามระบบ

---

## 🧱 Tech Stack

| ส่วน | เทคโนโลยี |
|------|-----------|
| Frontend | Next.js 16 (App Router, `/app`) + TypeScript strict |
| Styling | Tailwind CSS v4 (CSS-first ผ่าน `globals.css` เท่านั้น) |
| Icons | lucide-react |
| Font | Kanit (ผ่าน `next/font/google`) |
| Backend | Supabase — Auth, Postgres, Storage (`@supabase/ssr`) |

---

## 🚀 เริ่มต้นใช้งาน (Setup)

### 1) สร้างโปรเจกต์ (อ้างอิงคำสั่งจริงที่ใช้)

```bash
npx create-next-app@latest money-tracker-app \
  --ts --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --use-npm
```

### 2) ติดตั้ง Dependencies

```bash
npm install @supabase/ssr @supabase/supabase-js lucide-react
```

### 3) ตั้งค่า Environment Variables

```bash
cp .env.local.example .env.local
```

```env
# .env.local — เอาค่าจาก Supabase Dashboard → Project Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> ⚠️ `.env.local` ถูก gitignore ไว้แล้ว **ห้าม commit** ค่าจริงขึ้น repo

### 4) ตั้งค่า Supabase Database + Storage

1. เข้า [Supabase Dashboard](https://supabase.com/dashboard) → เลือกโปรเจกต์
2. ไปที่ **SQL Editor** → **New query**
3. คัดลอกเนื้อหาไฟล์ [`supabase/schema.sql`](supabase/schema.sql) ทั้งหมด → วาง → กด **Run**

สคริปต์จะสร้างให้อัตโนมัติ: ตาราง `profiles`/`transactions` + index, enum, trigger สร้าง
profile อัตโนมัติเมื่อมีสมาชิกใหม่, trigger `updated_at`, เปิด RLS + policies ทุกตาราง,
และ Storage bucket `slips` (private, 5 MB, เฉพาะรูป) พร้อม RLS ของ storage

### 5) ตั้งค่า Google OAuth

**Google Cloud Console:**
1. สร้าง OAuth 2.0 Client ID (Web application)
2. เพิ่ม Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
3. คัดลอก Client ID / Client Secret

**Supabase Dashboard:**
1. **Authentication → Providers → Google** → เปิด → ใส่ Client ID/Secret
2. **Authentication → URL Configuration → Redirect URLs** เพิ่ม:
   ```
   http://localhost:3000/auth/callback
   https://your-domain.com/auth/callback
   ```

### 6) รันแอป

```bash
npm run dev   # เปิด http://localhost:3000
```

---

## 🗂️ โครงสร้างโปรเจกต์ & การตัดสินใจ Server/Client

```
src/
├─ middleware.ts                      # รีเฟรช session + Protected Routes
├─ app/
│  ├─ globals.css                     # Tailwind v4 (CSS-first, @theme)
│  ├─ layout.tsx  page.tsx            # Root + Landing (Server)
│  ├─ (auth)/ login  register         # (Client) ฟอร์ม auth
│  ├─ auth/ callback  auth-code-error # แลก OAuth code เป็น session
│  ├─ api/auth/signout                # ออกจากระบบ (POST)
│  └─ (protected)/                    # ตรวจ auth + Navbar
│     ├─ dashboard                    # สรุปยอด (Server)
│     └─ transactions/ new  [id]/edit # CRUD
├─ components/  ui  auth  layout  transactions
└─ lib/  supabase/{client,server,middleware}  actions/{auth,transactions}  types  utils
```

- **Server Component**: landing, dashboard, list, edit — ดึงข้อมูล + ตรวจ auth ใกล้ DB
- **Client Component**: ฟอร์ม (`useActionState`), ปุ่มลบ (modal), Navbar (state/event)

---

## 🔒 ความปลอดภัย (Security Model)

- **RLS** เปิดทุกตาราง — แม้ anon key หลุด ผู้อื่นก็อ่าน/แก้ข้อมูลคนอื่นไม่ได้ (`auth.uid() = user_id`)
- Storage เป็น **private bucket** — เข้าถึงรูปผ่าน **signed URL** อายุ 1 ชม.
- ไฟล์เก็บใน path `{user_id}/...` และ policy ผูกสิทธิ์กับโฟลเดอร์ = user id
- ตรวจ auth 3 ชั้น: middleware → layout `(protected)` → RLS ที่ DB
- signout เป็น `POST` เท่านั้น (กัน CSRF/prefetch), callback กัน open-redirect

---

## ⚠️ Production Edge Cases & การป้องกัน

| ความเสี่ยง | การป้องกันที่ทำไว้ / ข้อแนะนำ |
|-----------|------------------------------|
| **Orphan files** — insert DB ล้มเหลวหลังอัปโหลด | ทำไว้แล้ว: ลบไฟล์ที่เพิ่งอัปโหลดทิ้งอัตโนมัติ |
| **ไฟล์เก่าค้าง** ตอนเปลี่ยนสลิป | ทำไว้แล้ว: ลบไฟล์เก่าหลัง update สำเร็จเท่านั้น |
| **ไฟล์อันตราย / ใหญ่เกิน** | จำกัด mime + 5 MB ที่ client, server action **และ** bucket |
| **Email confirmation เปิดอยู่** | ตรวจ `data.session` — ถ้าไม่มี แจ้งให้ยืนยันอีเมลก่อน |
| **สมัครด้วยอีเมลซ้ำ** | ตรวจ `identities.length === 0` แล้วแจ้งเตือน |
| **Session หมดอายุ** | middleware เรียก `getUser()` ทุก request เพื่อรีเฟรช token |
| **เงินติดลบ/ทศนิยม** | บังคับ `amount > 0` ทั้งที่ DB (`check`) และใน server action |
| **XSS / injection** | Supabase client (parameterized) + React escape by default |

**ควรทำเพิ่มก่อน production จริง:** rate limiting ที่หน้า login/register, ต่อ error tracking
(Sentry), storage cleanup job, pagination เมื่อข้อมูลเยอะ, ตั้ง `NEXT_PUBLIC_SITE_URL`
เป็น production URL, เปิด email confirmation กัน bot

---

## 📜 หมายเหตุ `middleware.ts` (Next.js 16)

Next.js 16 เปลี่ยนชื่อ convention `middleware` → `proxy` (จะเห็น warning ตอน build)
โค้ดทำงานได้ปกติ 100% หากต้องการเลี่ยง warning ให้เปลี่ยนชื่อไฟล์ `src/middleware.ts`
→ `src/proxy.ts` และชื่อฟังก์ชัน `middleware` → `proxy` (ตรรกะเหมือนเดิม)

---

## 🧞 คำสั่งที่ใช้บ่อย

```bash
npm run dev      # โหมดพัฒนา
npm run build    # build production
npm run start    # รัน production build
npm run lint     # ตรวจ lint
```

