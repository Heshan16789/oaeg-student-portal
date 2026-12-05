-- OAEG Student Portal: announcements and cover images
-- Run once in Supabase SQL Editor.

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 180),
  slug text not null unique,
  excerpt text not null check (char_length(excerpt) between 1 and 400),
  content text not null,
  category text not null default 'ANNOUNCEMENT'
    check (category in ('NEWS','EVENT','OPPORTUNITY','MEMBERSHIP','ANNOUNCEMENT')),
  cover_image text,
  status text not null default 'draft'
    check (status in ('draft','published')),
  published_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_announcement_has_date
    check (status <> 'published' or published_at is not null)
);

create index if not exists announcements_published_at_idx
  on public.announcements (published_at desc)
  where status = 'published';

create index if not exists announcements_status_created_idx
  on public.announcements (status, created_at desc);

alter table public.announcements enable row level security;

drop policy if exists "Approved members can read published announcements" on public.announcements;
create policy "Approved members can read published announcements"
on public.announcements for select to authenticated
using (
  status = 'published'
  and (
    public.is_current_user_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.approval_status = 'approved'
    )
  )
);

drop policy if exists "Admins can manage announcements" on public.announcements;
create policy "Admins can manage announcements"
on public.announcements for all to authenticated
using (public.is_current_user_admin())
with check (public.is_current_user_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'announcement-images',
  'announcement-images',
  false,
  5242880,
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Admins upload announcement images" on storage.objects;
create policy "Admins upload announcement images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'announcement-images'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.is_current_user_admin()
);

drop policy if exists "Admins update announcement images" on storage.objects;
create policy "Admins update announcement images"
on storage.objects for update to authenticated
using (bucket_id = 'announcement-images' and public.is_current_user_admin())
with check (bucket_id = 'announcement-images' and public.is_current_user_admin());

drop policy if exists "Admins delete announcement images" on storage.objects;
create policy "Admins delete announcement images"
on storage.objects for delete to authenticated
using (bucket_id = 'announcement-images' and public.is_current_user_admin());

drop policy if exists "Approved members and admins read announcement images" on storage.objects;
create policy "Approved members and admins read announcement images"
on storage.objects for select to authenticated
using (
  bucket_id = 'announcement-images'
  and (
    public.is_current_user_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.approval_status = 'approved'
    )
  )
);

create or replace function public.set_announcement_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_announcements_updated_at on public.announcements;
create trigger set_announcements_updated_at
before update on public.announcements
for each row execute function public.set_announcement_updated_at();
