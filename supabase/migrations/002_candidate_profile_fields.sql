-- Add candidate profile fields without replacing existing CareerHub data.
alter table public.profiles
  add column if not exists city text,
  add column if not exists address text,
  add column if not exists qualification text,
  add column if not exists institution text,
  add column if not exists graduation_year text,
  add column if not exists experience_years text,
  add column if not exists current_employer text,
  add column if not exists technical_skills text,
  add column if not exists preferred_countries text,
  add column if not exists linkedin_url text;
