# BioMed CareerHub — fresh homepage frontend

This is a new responsive static frontend based on the reference design.

## Preview
Open `index.html` in a browser. No build tools are required.

## Included
- Responsive Purple + White homepage
- Job keyword, country and job-type filters
- Biomedical job category quick filters
- Login/Register modal UI
- Job alert subscription UI
- Sample job cards clearly marked as demo data

## Important before publishing
This is a frontend starter, not a connected production job platform.
- Replace sample listings with verified jobs from permitted APIs/feeds or employer career pages.
- Configure Supabase URL and public anon key, then implement secure authentication, profile and private CV storage.
- Add a server-side scheduled job importer and duplicate handling. Never put service-role keys or provider secrets in browser JavaScript.
- Implement employer application links and application tracking; the current View job buttons are intentionally demo-only.
- Add privacy policy, terms, consent and CV retention/deletion controls.

Do not claim 50+ active sources, real-time updates or live vacancies until those integrations are implemented and tested.
