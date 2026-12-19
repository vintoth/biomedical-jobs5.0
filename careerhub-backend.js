/* Optional Supabase adapter. Existing static design and demo preview remain intact. */
(function () {
 "use strict";
 const cfg=window.CAREERHUB_CONFIG||{};
 const configured=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!String(cfg.supabaseUrl).includes("YOUR_")&&!String(cfg.supabaseAnonKey).includes("YOUR_");
 let client=null,user=null;
 const msg=document.getElementById("accountMsg");
 function say(s){if(msg)msg.textContent=s;}
 function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 function addFields(){
  const form=document.getElementById("accountForm");if(!form)return;
  if(!document.getElementById("careerhubNameLabel")){
   const label=document.createElement("label");label.id="careerhubNameLabel";label.textContent="Full name";
   const input=document.createElement("input");input.id="careerhubFullName";input.autocomplete="name";input.placeholder="Your full name";label.appendChild(input);form.insertBefore(label,form.firstChild);
  }
  if(!document.getElementById("careerhubCV")){
   const label=document.createElement("label");label.textContent="Upload CV (PDF, max 5 MB)";
   const file=document.createElement("input");file.type="file";file.id="careerhubCV";file.accept="application/pdf";label.appendChild(file);
   const upload=document.createElement("button");upload.type="button";upload.className="btn outline full";upload.textContent="Upload CV";
   upload.addEventListener("click",async()=>{
    try{
     if(!user)throw new Error("Please log in first.");
     const f=file.files[0];if(!f||f.type!=="application/pdf"||f.size>5242880)throw new Error("Choose a PDF CV smaller than 5 MB.");
     const path=user.id+"/cv-"+Date.now()+".pdf";
     const up=await client.storage.from("candidate-cvs").upload(path,f,{contentType:"application/pdf"});
     if(up.error)throw up.error;
     const saved=await client.from("profiles").update({cv_path:path}).eq("id",user.id);
     if(saved.error)throw saved.error;say("CV uploaded privately.");
    }catch(e){say(e.message||"CV upload failed.");}
   });
   form.appendChild(label);form.appendChild(upload);
  }
 }
 function toggleName(){
  const title=document.getElementById("modalTitle");const label=document.getElementById("careerhubNameLabel");
  if(label&&title)label.style.display=title.textContent.toLowerCase().includes("create")?"block":"none";
  say("Supabase authentication is connected. Enter your details to continue.");
 }
 async function refreshSession(){
  const r=await client.auth.getSession();user=r.data&&r.data.session?r.data.session.user:null;
  const account=document.querySelector(".account");
  if(account&&user&&!document.getElementById("careerhubSignOut")){
   const b=document.createElement("button");b.id="careerhubSignOut";b.className="btn outline";b.textContent="Logout";
   b.addEventListener("click",async()=>{const out=await client.auth.signOut();if(out.error)alert(out.error.message);else location.reload();});account.appendChild(b);
  }
 }
 async function accountSubmit(e){
  e.preventDefault();e.stopImmediatePropagation();const form=e.currentTarget;const email=form.querySelector('input[type="email"]').value.trim();
  const password=form.querySelector('input[type="password"]').value;const registering=document.getElementById("modalTitle").textContent.toLowerCase().includes("create");
  const button=document.getElementById("accountSubmit");button.disabled=true;
  try{
   let r;
   if(registering){const name=(document.getElementById("careerhubFullName")||{}).value||"";r=await client.auth.signUp({email,password,options:{data:{full_name:name.trim()}}});}
   else r=await client.auth.signInWithPassword({email,password});
   if(r.error)throw r.error;
   if(registering)say("Registration submitted. Check your email to confirm, then log in.");
   else{say("Login successful.");await refreshSession();document.getElementById("modal").classList.remove("show");}
  }catch(err){say(err.message||"Authentication failed.");}finally{button.disabled=false;}
 }
 async function loadJobs(){
  if(!client)return;
  const keyword=(document.getElementById("keyword").value||"").trim(),country=document.getElementById("country").value,type=document.getElementById("jobType").value;
  let q=client.from("jobs").select("id,title,company_name,country,city,employment_type,application_url,verified")
   .eq("status","published").or("expires_at.is.null,expires_at.gt."+new Date().toISOString()).order("published_at",{ascending:false}).limit(50);
  if(country)q=q.eq("country",country);if(type)q=q.eq("employment_type",type);
  if(keyword)q=q.or("title.ilike.%"+keyword+"%,company_name.ilike.%"+keyword+"%,category.ilike.%"+keyword+"%");
  const r=await q;if(r.error){console.warn("CareerHub job query:",r.error.message);return;}
  if(!r.data||!r.data.length)return;
  const list=document.getElementById("jobList");list.innerHTML="";
  document.getElementById("jobCount").textContent=r.data.length+" published jobs";
  r.data.forEach(j=>{
   const row=document.createElement("article");row.className="job-row";
   const initials=(j.company_name||"B").split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase();
   row.innerHTML='<div class="company-logo">'+esc(initials)+'</div><div class="job-info"><b>'+esc(j.title)+'</b><small>'+esc(j.company_name)+' · '+esc([j.city,j.country].filter(Boolean).join(", "))+(j.verified?' · Verified':' · Employer listing')+'</small></div><span class="tag">'+esc(j.employment_type)+'</span><a class="btn primary apply" target="_blank" rel="noopener noreferrer" href="'+esc(j.application_url)+'">Apply</a>';
   list.appendChild(row);
  });
  const note=document.querySelector(".notice");if(note)note.textContent="Published database listings. Check employer and vacancy details before applying.";
 }
 function start(){
  if(!configured||!window.supabase){console.info("CareerHub preview mode: configure supabase-config.js to enable account and database features.");return;}
  client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);addFields();
  const form=document.getElementById("accountForm");if(form)form.addEventListener("submit",accountSubmit,true);
  document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",toggleName));
  const title=document.getElementById("modalTitle");if(title)new MutationObserver(toggleName).observe(title,{childList:true,subtree:true,characterData:true});
  ["searchBtn"].forEach(id=>document.getElementById(id).addEventListener("click",loadJobs));
  ["keyword","country","jobType"].forEach(id=>document.getElementById(id).addEventListener(id==="keyword"?"keydown":"change",e=>{if(id!=="keyword"||e.key==="Enter")loadJobs();}));
  client.auth.onAuthStateChange(()=>refreshSession());refreshSession().then(loadJobs);
 }
 window.CareerHub={isConfigured:()=>!!configured,refreshJobs:loadJobs,currentUser:()=>user};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();