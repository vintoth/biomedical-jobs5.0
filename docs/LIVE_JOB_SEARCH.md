# BioMed CareerHub Live Job Search

## What this adds
- Live search from Jobicy (global remote roles) and Arbeitnow (primarily Europe/UK employer/ATS listings).
- Existing published Supabase jobs remain searchable and are merged with live results.
- Original source/application URLs and source attribution are retained.
- External listings are always marked `verified=false`; only an administrator can independently verify a vacancy.
- Daily collection mode upserts feed results into the existing `jobs` table using `(source_name, source_job_id)`.

## Deployment
1. Merge this branch into `main`.
2. In Supabase SQL Editor, run `supabase/migrations/005_live_job_sources.sql`.
3. Deploy the Edge Function folder `supabase/functions/job-search/index.ts` as a function named `job-search`. The repository's `supabase/config.toml` disables gateway JWT verification for this function because the website uses a Supabase publishable key. The function itself allows public read-only search and requires the exact service-role bearer token for `mode=sync`.
   The Supabase Edge Function runtime provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`; do not place the service-role key in the website or GitHub.
4. Hard-refresh the GitHub Pages website (Ctrl+Shift+R).

## Daily collection
Schedule a daily HTTP POST to:
`https://uwwojwvgaivtndyowfhe.supabase.co/functions/v1/job-search?mode=sync`
with header `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>`.
Configure this schedule in Supabase Cron / Scheduled Edge Functions and store the key in Supabase Vault or the scheduler's secret store. Never commit the key. Suggested schedule: daily at 03:17 UTC. Do not expose this endpoint with a service key in browser code.

## Important source limits
- Jobicy's public feed is remote-work focused and publishes a rolling recent window. CareerHub must show Jobicy as the source and link to the original listing.
- Arbeitnow's public API primarily covers Europe/UK; it is not a worldwide vacancy feed.
- Search results can be incomplete, and upstream API availability/rate limits can change.
- A listing disappearing from a feed is not proof that the vacancy closed. Expiry dates are conservative display controls, not employer confirmation.
- Check each source's current API terms before changing usage volume or presentation.

## Additional regional employer sources
The public search function also checks these employer-owned career pages directly:
- TBS India Telematic and Biomedical Services — dated India biomedical, hospital engineering, radiology QA and field-service vacancies.
- Acer Biomedicals LLP — India medical-device and biomedical engineering roles; dated cards older than 120 days are excluded.
- Sinoatrial Medical Technologies — current Chennai biomedical field sales/service opening.
- Biomagna Med — UAE biomedical medical-equipment engineer opening.

These pages are fetched at search time. Career-page listings are labelled with their employer as the source, link back to the employer's own page/application form, and remain `verified=false`. Some employers do not expose a per-vacancy application URL; in those cases the employer's career page is used. A page being listed as open is not a guarantee that the employer is still accepting applications, so applicants should confirm on the original page.

The new employer-page connectors are included in `supabase/functions/job-search/index.ts`. After merging, redeploy the `job-search` Edge Function from the updated source. Daily sync will also collect these sources when the existing scheduled `mode=sync` job is configured.

Additional Uganda hospital sources are also collected from the official International Specialized Hospital of Uganda (Biomedical Engineer vacancy) and Aga Khan University Hospital (Bio Medical Engineer, Nakawa Medical Center) vacancy pages. Their original application pages are retained. These are employer-listed vacancies, still marked unverified until checked by a CareerHub administrator.
