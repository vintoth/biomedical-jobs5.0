-- Live external job sources for BioMed CareerHub.
-- Existing jobs and candidate records are preserved.
alter table public.jobs
  add column if not exists source_checked_at timestamptz,
  add column if not exists source_expires_at timestamptz;

create index if not exists jobs_source_lookup_idx
  on public.jobs(source_name, source_job_id);

create index if not exists jobs_source_expiry_idx
  on public.jobs(status, expires_at);

comment on column public.jobs.verified is
  'True only after a CareerHub administrator independently checks the employer and vacancy. External API listings remain false.';
comment on column public.jobs.source_checked_at is
  'Last time CareerHub successfully refreshed this listing from its upstream source.';
