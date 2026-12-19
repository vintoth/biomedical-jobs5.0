-- CareerHub permission repair.
-- Run this after migrations 001 and 002 in Supabase SQL Editor.
-- RLS policies still restrict each candidate to their own profile.
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select on table public.jobs to anon, authenticated;
grant select on table public.employers to anon, authenticated;
grant select, insert, update on table public.applications to authenticated;
grant select, insert, update, delete on table public.saved_jobs to authenticated;
grant select, insert, update, delete on table public.job_alerts to authenticated;
grant execute on function public.is_careerhub_admin() to authenticated;
