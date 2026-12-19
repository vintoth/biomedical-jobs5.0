// BioMed CareerHub public job search + scheduled collection.
// Public providers are read-only. External listings are never marked verified.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const BIO_KEYS = ["biomedical", "clinical engineer", "medical equipment", "field service engineer", "medical device", "biomed", "dialysis technician", "medical equipment technician"];
const text = (v: unknown) => String(v ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const iso = (v: unknown): string | null => {
  if (!v) return null;
  const d = typeof v === "number" ? new Date(v * 1000) : new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
function relevant(j: any, q: string) {
  const title = String(j.title || "").toLowerCase();
  const description = String(j.description || "").toLowerCase();
  const category = String(j.category || "").toLowerCase();
  const tags = (j.tags || []).join(" ").toLowerCase();
  const hay = [title, description, category, tags].join(" ");

  // Direct biomedical and clinical-engineering role names, allowing common word order variations.
  const directRoleTitle =
    /\b(biomedical|biomed)\b/.test(title) &&
      /\b(engineer|technician|technologist|specialist)\b/.test(title) ||
    /\bclinical\s+(engineer|engineering technician|technician|technologist)\b/.test(title) ||
    /\bmedical\s+(equipment|device|instrumentation)\b.*\b(engineer|technician|technologist|specialist)\b/.test(title) ||
    /\b(engineer|technician|technologist|specialist)\b.*\bmedical\s+(equipment|device|instrumentation)\b/.test(title) ||
    /\bdialysis\b.*\b(engineer|technician|technologist|service)\b/.test(title) ||
    /\b(engineer|technician|technologist|service)\b.*\bdialysis\b/.test(title) ||
    /\b(radiology|imaging|ultrasound|x[- ]?ray|patient monitoring|laboratory equipment|lab equipment)\b.*\b(engineer|technician|technologist|service|maintenance)\b/.test(title) ||
    /\b(engineer|technician|technologist|service|maintenance)\b.*\b(radiology|imaging|ultrasound|x[- ]?ray|patient monitoring|laboratory equipment|lab equipment)\b/.test(title) ||
    /\bmedical device\b.*\b(service|field service|support)\b/.test(title);

  // A general service/maintenance title is relevant only when the vacancy itself
  // explicitly names medical equipment or a hospital diagnostic device.
  const serviceRoleTitle =
    /\b(field service|service|maintenance|repair|installation|technical support)\b.*\b(engineer|technician|specialist)\b/.test(title) ||
    /\b(engineer|technician|specialist)\b.*\b(field service|service|maintenance|repair|installation)\b/.test(title);

  const equipmentEvidence =
    /\b(patient monitor|patient monitoring|multiparameter monitor|ventilator|defibrillator|electrocardiograph|ecg machine|ecg|ultrasound( scanner| machine)?|x[- ]?ray( system| machine)?|ct scanner|mri scanner|dialysis machine|ha?emodialysis|anaesthesia machine|anesthesia machine|ha?ematology analy[sz]er|chemistry analy[sz]er|blood gas analy[sz]er|laboratory analy[sz]er|lab analy[sz]er|medical imaging equipment|medical devices?|medical equipment|hospital equipment|clinical equipment|icu equipment|operating theatre equipment)\b/.test([title, description].join(" "));

  if (!directRoleTitle && !(serviceRoleTitle && equipmentEvidence)) return false;

  // The default biomedical search includes matching roles; extra terms narrow results.
  const query = q.trim().toLowerCase();
  const words = query && query !== "biomedical" ? query.split(/\s+/).filter(Boolean) : [];
  return words.every(word => hay.includes(word));
}
function normaliseJobicy(j: any) {
  const title = text(j.jobTitle ?? j.title);
  const company = text(j.companyName ?? j.company_name ?? j.company);
  const url = j.url ?? j.jobUrl ?? j.application_url;
  if (!title || !company || !url) return null;
  const location = text(j.jobGeo ?? j.geo ?? j.location) || "Remote";
  const id = String(j.id ?? j.jobId ?? url);
  return {
    title, company_name: company, description: text(j.jobDescription ?? j.jobExcerpt ?? j.description),
    country: location, city: null, employment_type: text(j.jobType ?? j.type) || "Full-time",
    category: text(j.jobIndustry ?? j.industry),
    source_name: "Jobicy", source_job_id: id, source_url: String(url), application_url: String(url),
    published_at: iso(j.pubDate ?? j.publishedAt ?? j.published_at),
    expires_at: iso(j.expiryDate ?? j.expiry_date), verified: false, status: "published",
  };
}
function normaliseArbeitnow(j: any) {
  const title = text(j.title), company = text(j.company_name), url = j.url;
  if (!title || !company || !url) return null;
  const location = text(j.location) || (j.remote ? "Remote" : "Europe");
  return {
    title, company_name: company, description: text(j.description),
    country: location, city: null, employment_type: text((j.job_types || []).join(", ")) || "Full-time",
    category: text((j.tags || []).join(", ")),
    source_name: "Arbeitnow", source_job_id: String(j.slug ?? url), source_url: String(url), application_url: String(url),
    published_at: iso(j.created_at), expires_at: null, verified: false, status: "published",
  };
}
async function getJson(url: string) {
  const r = await fetch(url, { headers: { "Accept": "application/json", "User-Agent": "BioMedCareerHub/1.0 (job discovery; source attribution retained)" } });
  if (!r.ok) throw new Error(`Upstream returned HTTP ${r.status}`);
  return await r.json();
}
async function collect(q: string, country: string, type: string) {
  const errors: string[] = [];
  const jobs: any[] = [];
  // Jobicy is a global remote-jobs feed; keep its source attribution and original URL.
  try {
    const u = new URL("https://jobicy.com/api/jobs");
    u.searchParams.set("count", "100");
    u.searchParams.set("tag", "biomedical,biomed,clinical engineer,medical equipment,dialysis,medical device");
    const data = await getJson(u.toString());
    for (const raw of (data.jobs || data.data || [])) {
      const j = normaliseJobicy(raw);
      if (j && relevant(j, q)) jobs.push(j);
    }
  } catch (e) { errors.push("Jobicy: " + String(e)); }
  // Arbeitnow supplies employer/ATS listings, primarily Europe and the UK.
  try {
    const data = await getJson("https://www.arbeitnow.com/api/job-board-api");
    for (const raw of (data.data || [])) {
      const j = normaliseArbeitnow(raw);
      if (j && relevant(j, q)) jobs.push(j);
    }
  } catch (e) { errors.push("Arbeitnow: " + String(e)); }

  const seen = new Set<string>();
  const unique = jobs.filter(j => {
    const key = (j.source_name + "|" + j.source_job_id).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key); return true;
  }).filter(j => {
    if (country && !(j.country || "").toLowerCase().includes(country.toLowerCase())) return false;
    if (type && !(j.employment_type || "").toLowerCase().includes(type.toLowerCase())) return false;
    return true;
  }).sort((a,b) => (Date.parse(b.published_at || "") || 0) - (Date.parse(a.published_at || "") || 0));
  return { jobs: unique.slice(0, 60), errors };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);
  const mode = url.searchParams.get("mode") || "search";
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  if (mode === "search") {
    const q = text(url.searchParams.get("q") || "biomedical");
    const country = text(url.searchParams.get("country"));
    const type = text(url.searchParams.get("type"));
    try {
      const result = await collect(q, country, type);
      return json({ ...result, checked_at: new Date().toISOString(), note: "External listings are sourced from third-party feeds and are not independently verified by BioMed CareerHub. Apply on the original source page." });
    } catch (e) { return json({ jobs: [], error: String(e) }, 502); }
  }

  if (mode === "sync") {
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const auth = req.headers.get("Authorization") || "";
    if (!serviceKey || auth !== `Bearer ${serviceKey}`) return json({ error: "Not authorised" }, 401);
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const result = await collect("biomedical", "", "");
    const rows = result.jobs.map(j => ({ ...j, source_checked_at: new Date().toISOString(), expires_at: j.expires_at || new Date(Date.now() + 30*86400000).toISOString() }));
    let saved = 0, errors = [...result.errors];
    for (let i=0; i<rows.length; i+=100) {
      const batch = rows.slice(i, i+100);
      const { error } = await db.from("jobs").upsert(batch, { onConflict: "source_name,source_job_id", ignoreDuplicates: false });
      if (error) errors.push(error.message); else saved += batch.length;
    }
    return json({ saved, errors, checked_at: new Date().toISOString() });
  }
  return json({ error: "Unknown mode" }, 400);
});
