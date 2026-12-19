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

 function ensureProfileUI(){
  if(document.getElementById("careerhubProfile"))return;
  const section=document.createElement("section");section.id="careerhubProfile";section.style.cssText="display:none;width:94%;max-width:1100px;margin:24px auto 40px";
  section.innerHTML=`<style>
  #careerhubProfile .profile-card{background:#fff;border:1px solid #e7e1f3;border-radius:16px;padding:22px;box-shadow:0 4px 16px #24105c08}
  #careerhubProfile h2{margin:0 0 6px;color:#24105c}#careerhubProfile p{color:#77758d;font-size:13px}
  #careerhubProfile form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
  #careerhubProfile label{font-size:12px;font-weight:800;color:#342064}
  #careerhubProfile input,#careerhubProfile textarea{display:block;width:100%;padding:11px;border:1px solid #e7e1f3;border-radius:9px;margin-top:6px;font:inherit;color:#19123b}
  #careerhubProfile textarea{min-height:78px;resize:vertical}#careerhubProfile .wide{grid-column:1/-1}
  #careerhubProfile .profile-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}
  #careerhubProfile .profile-status{font-size:12px;color:#4310a5}
  @media(max-width:650px){#careerhubProfile form{grid-template-columns:1fr}#careerhubProfile .wide{grid-column:auto}}
  </style><div class="profile-card"><div class="section-head"><div><span class="flame">✚</span><h2>My Profile</h2></div><button type="button" id="careerhubBack" class="btn outline">Back to Home</button></div>
  <p>Complete your details once to build your biomedical career profile. Your information is visible only to your account unless you choose to share it.</p>
  <form id="careerhubProfileForm">
   <label>Full name<input name="full_name" autocomplete="name"></label><label>Phone number<input name="phone" autocomplete="tel"></label>
   <label>Country<input name="country" autocomplete="country-name"></label><label>City<input name="city" autocomplete="address-level2"></label>
   <label class="wide">Address<input name="address" autocomplete="street-address"></label>
   <label class="wide">Professional headline<input name="headline" placeholder="e.g. Biomedical Engineer | Medical Equipment Service"></label>
   <label>Highest qualification<input name="qualification" placeholder="Diploma / BSc / MSc"></label><label>College / University<input name="institution"></label>
   <label>Graduation year<input name="graduation_year" inputmode="numeric"></label><label>Experience (years)<input name="experience_years" placeholder="e.g. 3"></label>
   <label>Current / Previous Employer<input name="current_employer"></label><label>LinkedIn profile URL<input name="linkedin_url" type="url" placeholder="https://www.linkedin.com/in/..."></label>
   <label class="wide">Technical Skills<textarea name="technical_skills" placeholder="ECG, patient monitors, ventilators, calibration, troubleshooting..."></textarea></label>
   <label class="wide">Preferred Job Countries<textarea name="preferred_countries" placeholder="Uganda, UAE, Saudi Arabia, India..."></textarea></label>
  </form>
  <div class="profile-actions"><button type="button" id="careerhubSaveProfile" class="btn primary">Save Profile</button><label style="font-size:12px">Upload / Replace CV (PDF, max 5 MB)<input type="file" id="careerhubProfileCV" accept="application/pdf"></label><button type="button" id="careerhubUploadProfileCV" class="btn outline">Upload CV</button><button type="button" id="careerhubViewCV" class="btn outline" style="display:none">View Current CV</button></div>
  <p id="careerhubProfileStatus" class="profile-status" aria-live="polite"></p></div>`;
  document.querySelector("footer").before(section);
  document.getElementById("careerhubBack").addEventListener("click",()=>{section.style.display="none";document.querySelector("main").style.display="";});
  document.getElementById("careerhubSaveProfile").addEventListener("click",saveProfile);
  document.getElementById("careerhubUploadProfileCV").addEventListener("click",uploadProfileCV);
  document.getElementById("careerhubViewCV").addEventListener("click",viewCV);
 }
 function profileStatus(s){const el=document.getElementById("careerhubProfileStatus");if(el)el.textContent=s;}
 async function openProfile(){
  if(!user){say("Please log in to open your profile.");return;}
  ensureProfileUI();document.querySelector("main").style.display="none";document.getElementById("careerhubProfile").style.display="block";
  profileStatus("Loading your profile...");
  const r=await client.from("profiles").select("*").eq("id",user.id).maybeSingle();
  if(r.error){profileStatus("Could not load profile: "+r.error.message);return;}
  const form=document.getElementById("careerhubProfileForm");
  const fields=["full_name","phone","country","city","address","headline","qualification","institution","graduation_year","experience_years","current_employer","linkedin_url","technical_skills","preferred_countries"];
  fields.forEach(k=>{if(form.elements[k])form.elements[k].value=(r.data&&r.data[k])||((k==="full_name")?(user.user_metadata&&user.user_metadata.full_name)||"":"");});
  window.careerhubCvPath=r.data&&r.data.cv_path||null;
  document.getElementById("careerhubViewCV").style.display=window.careerhubCvPath?"inline-block":"none";
  profileStatus("You can update your details and save them here.");
  window.scrollTo(0,0);
 }
 async function saveProfile(){
  const form=document.getElementById("careerhubProfileForm");const data={id:user.id};
  ["full_name","phone","country","city","address","headline","qualification","institution","graduation_year","experience_years","current_employer","linkedin_url","technical_skills","preferred_countries"].forEach(k=>data[k]=form.elements[k].value.trim());
  const b=document.getElementById("careerhubSaveProfile");b.disabled=true;profileStatus("Saving profile...");
  const r=await client.from("profiles").upsert(data,{onConflict:"id"});
  b.disabled=false;profileStatus(r.error?"Save failed: "+r.error.message:"Profile saved successfully.");
 }
 async function uploadProfileCV(){
  try{
   const file=document.getElementById("careerhubProfileCV").files[0];
   if(!file||file.type!=="application/pdf"||file.size>5242880)throw new Error("Choose a PDF CV smaller than 5 MB.");
   const path=user.id+"/cv-"+Date.now()+".pdf";
   const up=await client.storage.from("candidate-cvs").upload(path,file,{contentType:"application/pdf"});
   if(up.error)throw up.error;
   const saved=await client.from("profiles").update({cv_path:path}).eq("id",user.id);
   if(saved.error)throw saved.error;
   window.careerhubCvPath=path;document.getElementById("careerhubViewCV").style.display="inline-block";profileStatus("CV uploaded privately.");
  }catch(e){profileStatus(e.message||"CV upload failed.");}
 }
 async function viewCV(){
  if(!window.careerhubCvPath)return;
  const r=await client.storage.from("candidate-cvs").createSignedUrl(window.careerhubCvPath,60);
  if(r.error){profileStatus("Unable to open CV: "+r.error.message);return;}
  window.open(r.data.signedUrl,"_blank","noopener");
 }
 
 async function refreshSession(){
  const r=await client.auth.getSession();user=r.data&&r.data.session?r.data.session.user:null;
  const account=document.querySelector(".account");
  if(account&&user&&!document.getElementById("careerhubMyProfile")){
   const p=document.createElement("button");p.id="careerhubMyProfile";p.className="btn outline";p.textContent="My Profile";
   p.addEventListener("click",openProfile);account.appendChild(p);
  }
  if(account&&user&&!document.getElementById("careerhubSignOut")){
   const b=document.createElement("button");b.id="careerhubSignOut";b.className="btn outline";b.textContent="Logout";
   b.addEventListener("click",async()=>{const out=await client.auth.signOut();if(out.error)alert(out.error.message);else location.reload();});account.appendChild(b);
  }
  if(account&&!user){
   document.getElementById("careerhubMyProfile")?.remove();
   document.getElementById("careerhubSignOut")?.remove();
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
  client=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);addFields();ensureProfileUI();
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