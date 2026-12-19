// Live job discovery layer. Loaded after careerhub-backend.js.
(function(){
  "use strict";
  const cfg=window.CAREERHUB_CONFIG||{};
  const ready=!!(cfg.supabaseUrl&&cfg.supabaseAnonKey&&window.supabase);
  const list=document.getElementById("jobList"), count=document.getElementById("jobCount");
  const note=document.querySelector(".notice");
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fmt=v=>{if(!v)return "Date not supplied";const d=new Date(v);return Number.isNaN(d.getTime())?"Date not supplied":d.toLocaleDateString(undefined,{day:"2-digit",month:"short",year:"numeric"});};
  const client=ready?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
  function render(rows,externalCount,errors){
    list.innerHTML="";
    count.textContent=rows.length+" listings found · "+externalCount+" live source results";
    if(!rows.length){list.innerHTML='<p class="empty-jobs">No matching live listings found. Try a broader keyword or another country.</p>';}
    rows.forEach(j=>{
      const title=esc(j.title),company=esc(j.company_name||j.company||"Employer"),where=esc([j.city,j.country].filter(Boolean).join(", ")||"Location not supplied");
      const source=esc(j.source_name||"CareerHub"),kind=esc(j.employment_type||"Not specified");
      const url=String(j.application_url||j.source_url||"#");
      const valid=/^https:\/\//i.test(url);
      const initials=(j.company_name||j.company||"B").split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase();
      const row=document.createElement("article");row.className="job-row";
      row.innerHTML='<div class="company-logo">'+esc(initials)+'</div><div class="job-info"><b>'+title+'</b><small>'+company+' · ⌖ '+where+'</small><small>Source: '+source+' · Posted: '+fmt(j.published_at)+'</small></div><span class="tag">'+kind+'</span>'+(valid?'<a class="btn primary apply" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">View / Apply</a>':'<span class="tag">Link unavailable</span>');
      list.appendChild(row);
    });
    if(note)note.textContent="Live source listings are provided by the named job feeds. BioMed CareerHub has not independently verified each vacancy; check availability and eligibility on the original employer/source page.";
    if(errors&&errors.length&&note)note.textContent+=" Some sources could not be reached: "+errors.join("; ");
  }
  async function load(){
    const q=(document.getElementById("keyword").value||"").trim()||"biomedical";
    const country=document.getElementById("country").value||"";
    const type=document.getElementById("jobType").value||"";
    count.textContent="Searching live job sources…";
    const params=new URLSearchParams({mode:"search",q,country,type});
    let external=[],errors=[];
    try{
      const r=await fetch(cfg.supabaseUrl+"/functions/v1/job-search?"+params.toString(),{headers:{apikey:cfg.supabaseAnonKey,Authorization:"Bearer "+cfg.supabaseAnonKey}});
      const data=await r.json();if(!r.ok)throw new Error(data.error||"Live search unavailable");
      external=data.jobs||[];errors=data.errors||[];
    }catch(e){errors.push(String(e));}
    let stored=[];
    if(client){
      let query=client.from("jobs").select("id,title,company_name,country,city,employment_type,category,application_url,source_url,source_name,source_job_id,published_at,expires_at,verified,description").eq("status","published").or("expires_at.is.null,expires_at.gt."+new Date().toISOString()).order("published_at",{ascending:false}).limit(60);
      const r=await query;
      if(!r.error){
        const terms=q.toLowerCase().split(/\\s+/).filter(Boolean);
        stored=(r.data||[]).filter(j=>{
          const hay=[j.title,j.company_name,j.description,j.category].join(" ").toLowerCase();
          return terms.every(term=>hay.includes(term))&&(!country||(j.country||"").toLowerCase().includes(country.toLowerCase()))&&(!type||(j.employment_type||"").toLowerCase().includes(type.toLowerCase()));
        });
      }else errors.push("CareerHub database: "+r.error.message);
    }
    const map=new Map();
    [...stored,...external].forEach(j=>{const key=(j.source_name||"CareerHub")+"|"+(j.source_job_id||j.id||j.application_url);if(!map.has(key))map.set(key,j);});
    const rows=[...map.values()].sort((a,b)=>(Date.parse(b.published_at||"")||0)-(Date.parse(a.published_at||"")||0));
    render(rows,external.length,errors);
  }
  function bind(){
    const btn=document.getElementById("searchBtn");
    btn.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();load();},true);
    ["keyword","country","jobType"].forEach(id=>{
      const el=document.getElementById(id);
      el.addEventListener(id==="keyword"?"keydown":"change",e=>{
        if(id==="keyword"&&e.key!=="Enter")return;
        e.stopImmediatePropagation();if(id==="keyword")e.preventDefault();load();
      },true);
    });
    document.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",e=>{
      e.preventDefault();e.stopImmediatePropagation();document.getElementById("keyword").value=b.dataset.category||"biomedical";load();document.getElementById("jobs").scrollIntoView({behavior:"smooth"});
    },true));
    load();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bind);else bind();
  window.BioMedLiveJobs={refresh:load};
})();
