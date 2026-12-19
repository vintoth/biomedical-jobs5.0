# BioMed CareerHub — backend setup

This update is additive. It preserves the existing homepage layout, styles, navigation, and sample preview. The live GitHub Pages website will not use a database until this branch is reviewed, merged, and configured.

## Included
- Supabase schema for candidate profiles, employers, jobs, applications, saved jobs, and job alerts.
- Row Level Security (RLS) on user and job data.
- Private PDF CV bucket, maximum 5 MB.
- Optional frontend adapter for email/password registration and login, CV upload, and published job search.
- Existing sample listings remain as a preview fallback when the database has no published jobs.

## 1. Create Supabase project
1. Create a project at https://supabase.com/dashboard.
2. Open Project Settings → API and copy the Project URL and anon/public key.
3. Run the complete SQL file supabase/migrations/001_careerhub_platform.sql in the Supabase SQL Editor.
4. Never put the service_role key in browser code.

## 2. Configure frontend
Edit supabase-config.js and replace YOUR_SUPABASE_PROJECT_URL and YOUR_SUPABASE_ANON_PUBLIC_KEY. Only the anon/public key belongs in this file; RLS protects the database.

## 3. Deploy
Review the GitHub pull request and merge only when satisfied. GitHub Pages should deploy from main. Existing visual design is unchanged.

## 4. Authentication and CV
Registration creates a candidate account. Email confirmation may be required depending on Supabase Auth settings. Set the correct Site URL and redirect URLs under Authentication → URL Configuration. Logged-in users can upload PDF CVs up to 5 MB; files are private and stored in a folder named after the user's UUID. Add privacy notice, consent, retention, and deletion procedures before collecting real CVs.

## 5. Job publishing
The public search reads only jobs with status=published and a non-expired expiry date. New rows default to draft. Admin review is required before publication. Use employer-authorised feeds, official APIs under their current terms, or employer career links. Verify employer, vacancy, location, and application URL. Set verified=true only after a real check. Keep source_name and source_url for traceability.

Example admin publication after reviewing a record:
    update public.jobs set status='published', verified=true, published_at=now() where id='JOB_UUID';

## 6. Assign the first admin
After registering and confirming the owner's account, run this once in Supabase SQL Editor, replacing the email:
    update public.profiles set role='admin' where id=(select id from auth.users where email='YOUR_ADMIN_EMAIL');
Only a trusted project owner should do this. New accounts are candidates by default; there is no public role selector.

## 7. Not yet enabled
- No provider API credentials were supplied, so automated worldwide job imports are not enabled.
- Employer dashboard and self-service employer verification are not included in this foundation; admins manage employers and job publication.
- Application records can be stored, but candidate application-tracking and employer applicant-management screens need a separate UI phase.
- Job alert rows can be saved, but email delivery requires a configured email provider.
- Free-tier limits, pauses, and API terms can change; check current provider pricing and terms.

## Security checklist
- Never commit passwords, service-role keys, API secrets, or public CV URLs.
- Keep the CV bucket private and use authenticated access or short-lived signed URLs.
- Keep RLS enabled on every user-data table.
- Do not allow users to set their own role.
- Add privacy policy, terms, contact details, data deletion, and CV retention controls.
- Test with two separate candidate accounts before launch.

## 8. Candidate My Profile dashboard
The additive migration `supabase/migrations/002_candidate_profile_fields.sql` adds education, experience, skills, location, preferred-country, and LinkedIn fields to the existing `profiles` table. Run this migration once in Supabase SQL Editor after the original migration. It does not delete or replace existing profile data.

After a candidate signs in, the **My Profile** button opens the profile dashboard. Candidates can save their personal and professional details, upload or replace a PDF CV (maximum 5 MB), and open their current CV through a short-lived signed URL. The CV bucket remains private. Do not make the bucket public or expose service-role credentials.
