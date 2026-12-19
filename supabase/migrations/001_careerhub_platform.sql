-- BioMed CareerHub database foundation. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, phone text, country text, headline text, cv_path text,
 role text not null default 'candidate' check (role in ('candidate','employer','admin')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.employers (
 id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete set null,
 company_name text not null, website text, country text,
 verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
 created_at timestamptz not null default now()
);
create table if not exists public.jobs (
 id uuid primary key default gen_random_uuid(), employer_id uuid references public.employers(id) on delete set null,
 title text not null, company_name text not null, description text not null default '',
 country text not null, city text, employment_type text not null default 'Full-time', category text,
 source_name text, source_url text, application_url text not null, source_job_id text,
 status text not null default 'draft' check (status in ('draft','published','expired','rejected')),
 verified boolean not null default false, published_at timestamptz, expires_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique (source_name, source_job_id)
);
create index if not exists jobs_public_search_idx on public.jobs(status,country,employment_type,published_at desc);
create index if not exists jobs_title_search_idx on public.jobs using gin(to_tsvector('english',coalesce(title,'')||' '||coalesce(company_name,'')||' '||coalesce(description,'')));
create table if not exists public.applications (
 id uuid primary key default gen_random_uuid(), job_id uuid not null references public.jobs(id) on delete cascade,
 candidate_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'submitted' check (status in ('submitted','viewed','shortlisted','rejected','withdrawn')),
 cover_note text, created_at timestamptz not null default now(), unique(job_id,candidate_id)
);
create table if not exists public.saved_jobs (
 candidate_id uuid not null references auth.users(id) on delete cascade,
 job_id uuid not null references public.jobs(id) on delete cascade, created_at timestamptz not null default now(),
 primary key(candidate_id,job_id)
);
create table if not exists public.job_alerts (
 id uuid primary key default gen_random_uuid(), candidate_id uuid not null references auth.users(id) on delete cascade,
 keyword text, country text, employment_type text, active boolean not null default true, created_at timestamptz not null default now()
);
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end; $$;
drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists jobs_updated_at on public.jobs;
create trigger jobs_updated_at before update on public.jobs for each row execute function public.set_updated_at();
create or replace function public.prevent_profile_role_change() returns trigger language plpgsql as $$
begin
 if new.role is distinct from old.role and current_user not in ('postgres','supabase_admin') and coalesce(auth.jwt()->>'app_role','') <> 'admin' then
  raise exception 'Profile role can only be changed by a trusted administrator';
 end if;
 return new;
end; $$;
drop trigger if exists profiles_role_guard on public.profiles;
create trigger profiles_role_guard before update on public.profiles for each row execute function public.prevent_profile_role_change();
create or replace function public.is_careerhub_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin');
$$;
alter table public.profiles enable row level security;
alter table public.employers enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.job_alerts enable row level security;
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles for select to authenticated using(id=auth.uid() or public.is_careerhub_admin());
drop policy if exists "profiles insert own candidate" on public.profiles;
create policy "profiles insert own candidate" on public.profiles for insert to authenticated with check(id=auth.uid() and role='candidate');
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated using(id=auth.uid() or public.is_careerhub_admin()) with check(id=auth.uid() or public.is_careerhub_admin());
drop policy if exists "verified employers public" on public.employers;
create policy "verified employers public" on public.employers for select to anon,authenticated using(verification_status='verified' or owner_id=auth.uid() or public.is_careerhub_admin());
drop policy if exists "admin manage employers" on public.employers;
create policy "admin manage employers" on public.employers for all to authenticated using(public.is_careerhub_admin()) with check(public.is_careerhub_admin());
drop policy if exists "published jobs public" on public.jobs;
create policy "published jobs public" on public.jobs for select to anon,authenticated using((status='published' and (expires_at is null or expires_at>now())) or public.is_careerhub_admin());
drop policy if exists "admin manage jobs" on public.jobs;
create policy "admin manage jobs" on public.jobs for all to authenticated using(public.is_careerhub_admin()) with check(public.is_careerhub_admin());
drop policy if exists "candidate read own applications" on public.applications;
create policy "candidate read own applications" on public.applications for select to authenticated using(candidate_id=auth.uid() or public.is_careerhub_admin());
drop policy if exists "candidate submit application" on public.applications;
create policy "candidate submit application" on public.applications for insert to authenticated with check(candidate_id=auth.uid());
drop policy if exists "candidate withdraw own application" on public.applications;
create policy "candidate withdraw own application" on public.applications for update to authenticated using(candidate_id=auth.uid()) with check(candidate_id=auth.uid() and status='withdrawn');
drop policy if exists "admin manage applications" on public.applications;
create policy "admin manage applications" on public.applications for all to authenticated using(public.is_careerhub_admin()) with check(public.is_careerhub_admin());
drop policy if exists "saved jobs own" on public.saved_jobs;
create policy "saved jobs own" on public.saved_jobs for all to authenticated using(candidate_id=auth.uid()) with check(candidate_id=auth.uid());
drop policy if exists "job alerts own" on public.job_alerts;
create policy "job alerts own" on public.job_alerts for all to authenticated using(candidate_id=auth.uid()) with check(candidate_id=auth.uid());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('candidate-cvs','candidate-cvs',false,5242880,array['application/pdf'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['application/pdf'];
drop policy if exists "candidate upload own CV" on storage.objects;
create policy "candidate upload own CV" on storage.objects for insert to authenticated with check(bucket_id='candidate-cvs' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "candidate read own CV" on storage.objects;
create policy "candidate read own CV" on storage.objects for select to authenticated using(bucket_id='candidate-cvs' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_careerhub_admin()));
drop policy if exists "candidate update own CV" on storage.objects;
create policy "candidate update own CV" on storage.objects for update to authenticated using(bucket_id='candidate-cvs' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='candidate-cvs' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "candidate delete own CV" on storage.objects;
create policy "candidate delete own CV" on storage.objects for delete to authenticated using(bucket_id='candidate-cvs' and (storage.foldername(name))[1]=auth.uid()::text);
create or replace function public.handle_new_careerhub_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')); return new; end; $$;
drop trigger if exists on_careerhub_user_created on auth.users;
create trigger on_careerhub_user_created after insert on auth.users for each row execute function public.handle_new_careerhub_user();
