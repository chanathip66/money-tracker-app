-- ============================================================================
-- Money Tracker App — Database Schema, RLS, Triggers & Storage
-- ----------------------------------------------------------------------------
-- วิธีใช้:
--   Supabase Dashboard → SQL Editor → วางไฟล์นี้ทั้งหมด → กด "Run"
--   (สคริปต์นี้เขียนแบบ idempotent รันซ้ำได้โดยไม่พัง)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0) Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";      -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- 1) ENUM: ประเภทของรายการ (รายรับ / รายจ่าย)
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'transaction_type') then
    create type public.transaction_type as enum ('income', 'expense');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 2) ตาราง profiles — ผูก 1:1 กับ auth.users
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid        primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'ข้อมูลโปรไฟล์ผู้ใช้ ผูกกับ auth.users แบบ 1:1';

-- ---------------------------------------------------------------------------
-- 3) ตาราง transactions — รายรับ/รายจ่าย
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id            uuid                     primary key default gen_random_uuid(),
  user_id       uuid                     not null references auth.users (id) on delete cascade,
  type          public.transaction_type  not null,
  amount        numeric(14, 2)           not null check (amount > 0),
  category      text                     not null default 'อื่นๆ',
  note          text,
  slip_path     text,                    -- path ของไฟล์สลิปใน Storage (ไม่ใช่ public url)
  occurred_at   date                     not null default current_date,
  created_at    timestamptz              not null default now(),
  updated_at    timestamptz              not null default now()
);

comment on table public.transactions is 'รายการรายรับ-รายจ่ายของผู้ใช้แต่ละคน';

-- Index เร่งการ query ตาม user + วันที่ (หน้ารายการเรียงตามวันที่ล่าสุด)
create index if not exists transactions_user_id_occurred_at_idx
  on public.transactions (user_id, occurred_at desc, created_at desc);

create index if not exists transactions_user_id_type_idx
  on public.transactions (user_id, type);

-- ---------------------------------------------------------------------------
-- 4) Trigger: อัปเดต updated_at อัตโนมัติทุกครั้งที่ UPDATE
-- ---------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_transactions_updated_at on public.transactions;
create trigger set_transactions_updated_at
  before update on public.transactions
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- 5) Trigger: สร้าง profile อัตโนมัติเมื่อมี user ใหม่ใน auth.users
--    (รองรับทั้ง Email/Password และ Google OAuth)
--    - security definer + search_path ล็อกไว้ ป้องกัน privilege escalation
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do update
    set email      = excluded.email,
        full_name  = coalesce(public.profiles.full_name, excluded.full_name),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 6) เปิดใช้งาน Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.transactions enable row level security;

-- ---------------------------------------------------------------------------
-- 7) RLS Policies — profiles (เจ้าของเท่านั้นที่เข้าถึงได้)
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ( (select auth.uid()) = id );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ( (select auth.uid()) = id )
  with check ( (select auth.uid()) = id );

-- หมายเหตุ: ไม่เปิด INSERT/DELETE ให้ client โดยตรง
--   INSERT ทำผ่าน trigger (security definer) เท่านั้น
--   DELETE ทำผ่าน cascade เมื่อ auth.users ถูกลบ

-- ---------------------------------------------------------------------------
-- 8) RLS Policies — transactions (เจ้าของเท่านั้น ทำได้ครบทุก action)
-- ---------------------------------------------------------------------------
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
  on public.transactions for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
  on public.transactions for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
  on public.transactions for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- ---------------------------------------------------------------------------
-- 9) Storage Bucket: 'slips' (private) สำหรับเก็บรูปสลิป
--    โครงสร้าง path:  {user_id}/{transaction_or_uuid}.{ext}
--    -> ใช้ folder ชั้นแรกเป็น user_id เพื่อผูกสิทธิ์ด้วย RLS
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'slips',
  'slips',
  false,                                   -- private bucket (เข้าถึงผ่าน signed url เท่านั้น)
  5242880,                                 -- จำกัด 5 MB ต่อไฟล์
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- 10) RLS Policies — storage.objects (เฉพาะ bucket 'slips')
--     ผู้ใช้เข้าถึงได้เฉพาะไฟล์ที่อยู่ใน "โฟลเดอร์ชื่อ = user id ของตัวเอง"
--     storage.foldername(name)[1] = โฟลเดอร์ชั้นแรกของ path
-- ---------------------------------------------------------------------------
drop policy if exists "slips_select_own" on storage.objects;
create policy "slips_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'slips'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "slips_insert_own" on storage.objects;
create policy "slips_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'slips'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "slips_update_own" on storage.objects;
create policy "slips_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'slips'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'slips'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

drop policy if exists "slips_delete_own" on storage.objects;
create policy "slips_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'slips'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

-- ============================================================================
-- เสร็จสิ้น — Schema พร้อมใช้งานสำหรับ Production
-- ============================================================================
