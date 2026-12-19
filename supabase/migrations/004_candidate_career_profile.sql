-- CareerHub candidate career profile expansion.
-- Run once in Supabase SQL Editor after migrations 001, 002 and 003.
-- Existing profile, CV, account and job data are preserved.
alter table public.profiles
  add column if not exists work_experience text,
  add column if not exists internship_details text,
  add column if not exists workshops text,
  add column if not exists certifications text,
  add column if not exists profile_photo_path text;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('candidate-avatars','candidate-avatars',false,2097152,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update
set public=false,file_size_limit=2097152,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "candidate upload own avatar" on storage.objects;
create policy "candidate upload own avatar" on storage.objects
for insert to authenticated
with check(bucket_id='candidate-avatars' and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "candidate read own avatar" on storage.objects;
create policy "candidate read own avatar" on storage.objects
for select to authenticated
using(bucket_id='candidate-avatars' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_careerhub_admin()));

drop policy if exists "candidate update own avatar" on storage.objects;
create policy "candidate update own avatar" on storage.objects
for update to authenticated
using(bucket_id='candidate-avatars' and (storage.foldername(name))[1]=auth.uid()::text)
with check(bucket_id='candidate-avatars' and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "candidate delete own avatar" on storage.objects;
create policy "candidate delete own avatar" on storage.objects
for delete to authenticated
using(bucket_id='candidate-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
