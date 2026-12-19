/* Optional Supabase adapter. Existing static design and demo preview remain intact. */
(function () {
 "use strict";
 const cfg=window.CAREERHUB_CONFIG||{};
 const configured=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!String(cfg.supabaseUrl).includes("YOUR_")&&!String(cfg.supabaseAnonKey).includes("YOUR_");
 let client=null,user=null;
 const msg=document.getElementById("accountMsg");
 function say(s){if(msg)msg.textContent=s;}
 function showNotice(s){
  let n=document.getElementById("careerhubNotice");
  if(!n){n=document.createElement("div");n.id="careerhubNotice";n.setAttribute("role","status");n.style.cssText="position:fixed;z-index:99999;top:82px;right:18px;max-width:min(420px,calc(100vw - 36px));padding:14px 18px;border-radius:12px;background:#e9f8ef;color:#14532d;border:1px solid #b7e4c7;box-shadow:0 8px 28px #0002;font-weight:700;font-size:14px";document.body.appendChild(n);}
  n.textContent="✓ "+s;n.style.display="block";
  clearTimeout(window.__careerhubNoticeTimer);window.__careerhubNoticeTimer=setTimeout(()=>{n.style.display="none";},5500);
 }
 function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 function addFields(){}
 function toggleName(){
  say("Enter your email and password to continue.");
 }

 function ensureProfileUI(){
  if(document.getElementById("careerhubProfile"))return;
  const section=document.createElement("section");section.id="careerhubProfile";section.style.cssText="display:none;width:94%;max-width:1100px;margin:24px auto 40px";
  section.innerHTML=`<style>
  #careerhubProfile .profile-card{background:#fff;border:1px solid #e7e1f3;border-radius:16px;padding:22px;box-shadow:0 4px 16px #24105c08;margin-bottom:16px}
  #careerhubProfile h2{margin:0 0 6px;color:#24105c}#careerhubProfile h3{margin:0 0 12px;color:#342064;font-size:17px}
  #careerhubProfile p{color:#77758d;font-size:13px}
  #careerhubProfile form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
  #careerhubProfile label{font-size:12px;font-weight:800;color:#342064}
  #careerhubProfile input,#careerhubProfile textarea{display:block;width:100%;padding:11px;border:1px solid #e7e1f3;border-radius:9px;margin-top:6px;font:inherit;color:#19123b;box-sizing:border-box}
  #careerhubProfile textarea{min-height:100px;resize:vertical}#careerhubProfile .wide{grid-column:1/-1}
  #careerhubProfile .profile-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}
  #careerhubProfile .profile-status{font-size:12px;color:#4310a5}
  #careerhubProfile .avatar-row{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
  #careerhubProfile .avatar{width:104px;height:104px;border-radius:50%;object-fit:cover;background:#f1edf8;border:2px solid #e7e1f3}
  @media(max-width:650px){#careerhubProfile form{grid-template-columns:1fr}#careerhubProfile .wide{grid-column:auto}}
  </style>
  <div class="profile-card"><div class="section-head"><div><span class="flame">✚</span><h2>My Profile</h2></div><button type="button" id="careerhubBack" class="btn outline">Back to Home</button></div>
  <p>Register and login with email and password only. Add your career information here whenever you are ready.</p>
  <div class="avatar-row"><img id="careerhubAvatarPreview" class="avatar" alt="Profile photo"><div><b>Profile Photo</b><p>JPG, PNG or WebP · Maximum 2 MB</p><input type="file" id="careerhubAvatarFile" accept="image/jpeg,image/png,image/webp"><button type="button" id="careerhubUploadAvatar" class="btn outline">Upload Photo</button></div></div>
  </div>
  <div class="profile-card"><h3>1. Personal Details</h3><form id="careerhubProfileForm">
   <label>Full name<input name="full_name" autocomplete="name"></label><label>Phone number<input name="phone" autocomplete="tel"></label>
   <label>Country<input name="country" autocomplete="country-name"></label><label>City<input name="city" autocomplete="address-level2"></label>
   <label class="wide">Address<input name="address" autocomplete="street-address"></label>
   <label class="wide">Professional headline<input name="headline" placeholder="Biomedical Engineer | Medical Equipment Service"></label>
   <label>Highest qualification<input name="qualification" placeholder="Diploma / BSc / MSc"></label><label>College / University<input name="institution"></label>
   <label>Graduation year<input name="graduation_year" inputmode="numeric"></label><label>Overall experience (years)<input name="experience_years"></label>
   <label>Current / Previous Employer<input name="current_employer"></label><label>LinkedIn profile URL<input name="linkedin_url" type="url"></label>
  </form></div>
  <div class="profile-card"><h3>2. Work Experience</h3><p>Each line can contain: Job title | Company | Country | Duration | Responsibilities.</p><textarea id="careerhubWorkExperience" placeholder="Biomedical Engineer | ABC Hospital | Uganda | 2023–2025 | Preventive maintenance, breakdown service"></textarea></div>
  <div class="profile-card"><h3>3. Internship Details</h3><p>Add each internship on a separate line: Role | Hospital / Company | Duration | Work handled.</p><textarea id="careerhubInternships" placeholder="Biomedical Intern | XYZ Hospital | 3 months | Patient monitor and ECG maintenance"></textarea></div>
  <div class="profile-card"><h3>4. Workshops & Training</h3><p>Add workshop or training details, one per line.</p><textarea id="careerhubWorkshops" placeholder="Patient Monitor Maintenance Workshop | 2025 | ABC Institute"></textarea></div>
  <div class="profile-card"><h3>5. Certifications</h3><p>Add certificate name, issuing organisation and year, one per line.</p><textarea id="careerhubCertifications" placeholder="Medical Equipment Safety | ABC Institute | 2025"></textarea></div>
  <div class="profile-card"><h3>6. Technical Skills</h3><p>Separate skills with commas.</p><textarea id="careerhubSkills" placeholder="ECG, Patient Monitor, Ventilator, Defibrillator, Calibration, Troubleshooting, PCB servicing"></textarea></div>
  <div class="profile-card"><h3>7. Job Preferences & CV</h3><form><label class="wide">Preferred Job Countries<textarea id="careerhubPreferredCountries" placeholder="Uganda, UAE, Saudi Arabia, India..."></textarea></label></form>
   <div class="profile-actions"><label>Upload / Replace CV (PDF, max 5 MB)<input type="file" id="careerhubProfileCV" accept="application/pdf"></label><button type="button" id="careerhubUploadProfileCV" class="btn outline">Upload CV</button><button type="button" id="careerhubViewCV" class="btn outline" style="display:none">View Current CV</button><button type="button" id="careerhubSaveProfile" class="btn primary">Save All Profile Details</button></div>
  </div><p id="careerhubProfileStatus" class="profile-status" aria-live="polite"></p>`;
  document.querySelector("footer").before(section);
  document.getElementById("careerhubBack").addEventListener("click",()=>{section.style.display="none";document.querySelector("main").style.display="";});
  document.getElementById("careerhubSaveProfile").addEventListener("click",saveProfile);
  document.getElementById("careerhubUploadProfileCV").addEventListener("click",uploadProfileCV);
  document.getElementById("careerhubViewCV").addEventListener("click",viewCV);
  document.getElementById("careerhubUploadAvatar").addEventListener("click",uploadAvatar);
 }
 function profileStatus(s){const el=document.getElementById("careerhubProfileStatus");if(el)el.textContent=s;}
 async function openProfile(){
  if(!user){say("Please log in to open your profile.");return;}
  ensureProfileUI();document.querySelector("main").style.display="none";document.getElementById("careerhubProfile").style.display="block";
  profileStatus("Loading your profile...");
  const r=await client.from("profiles").select("*").eq("id",user.id).maybeSingle();
  if(r.error){profileStatus("Could not load profile: "+r.error.message);return;}
  const d=r.data||{},form=document.getElementById("careerhubProfileForm");
  ["full_name","phone","country","city","address","headline","qualification","institution","graduation_year","experience_years","current_employer","linkedin_url"].forEach(k=>{if(form.elements[k])form.elements[k].value=d[k]||"";});
  document.getElementById("careerhubWorkExperience").value=d.work_experience||"";
  document.getElementById("careerhubInternships").value=d.internship_details||"";
  document.getElementById("careerhubWorkshops").value=d.workshops||"";
  document.getElementById("careerhubCertifications").value=d.certifications||"";
  document.getElementById("careerhubSkills").value=d.technical_skills||"";
  document.getElementById("careerhubPreferredCountries").value=d.preferred_countries||"";
  window.careerhubCvPath=d.cv_path||null;window.careerhubAvatarPath=d.profile_photo_path||null;
  document.getElementById("careerhubViewCV").style.display=window.careerhubCvPath?"inline-block":"none";
  const avatar=document.getElementById("careerhubAvatarPreview");avatar.removeAttribute("src");
  if(window.careerhubAvatarPath){const signed=await client.storage.from("candidate-avatars").createSignedUrl(window.careerhubAvatarPath,3600);if(!signed.error)avatar.src=signed.data.signedUrl;}
  profileStatus("Update any section and click Save All Profile Details.");
  window.scrollTo(0,0);
 }
 async function saveProfile(){
  const form=document.getElementById("careerhubProfileForm"),data={id:user.id};
  ["full_name","phone","country","city","address","headline","qualification","institution","graduation_year","experience_years","current_employer","linkedin_url"].forEach(k=>data[k]=form.elements[k].value.trim());
  data.work_experience=document.getElementById("careerhubWorkExperience").value.trim();
  data.internship_details=document.getElementById("careerhubInternships").value.trim();
  data.workshops=document.getElementById("careerhubWorkshops").value.trim();
  data.certifications=document.getElementById("careerhubCertifications").value.trim();
  data.technical_skills=document.getElementById("careerhubSkills").value.trim();
  data.preferred_countries=document.getElementById("careerhubPreferredCountries").value.trim();
  const b=document.getElementById("careerhubSaveProfile");b.disabled=true;profileStatus("Saving all profile details...");
  const r=await client.from("profiles").upsert(data,{onConflict:"id"});
  b.disabled=false;profileStatus(r.error?"Save failed: "+r.error.message:"All profile details saved successfully.");if(!r.error)showNotice("Profile details saved successfully.");
 }
 async function uploadAvatar(){
  try{
   const file=document.getElementById("careerhubAvatarFile").files[0];
   if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>2097152)throw new Error("Choose a JPG, PNG or WebP photo smaller than 2 MB.");
   const path=user.id+"/avatar-"+Date.now();
   const up=await client.storage.from("candidate-avatars").upload(path,file,{contentType:file.type,upsert:true});
   if(up.error)throw up.error;
   const saved=await client.from("profiles").update({profile_photo_path:path}).eq("id",user.id);
   if(saved.error)throw saved.error;
   window.careerhubAvatarPath=path;
   const signed=await client.storage.from("candidate-avatars").createSignedUrl(path,3600);
   if(!signed.error)document.getElementById("careerhubAvatarPreview").src=signed.data.signedUrl;
   profileStatus("Profile photo uploaded successfully.");showNotice("Profile photo uploaded successfully.");
  }catch(e){profileStatus(e.message||"Photo upload failed.");}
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
   window.careerhubCvPath=path;document.getElementById("careerhubViewCV").style.display="inline-block";profileStatus("CV uploaded privately.");showNotice("CV uploaded successfully.");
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
  document.querySelectorAll('.account [data-open="login"],.account [data-open="register"]').forEach(el=>{el.style.display=user?"none":"";});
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
   if(registering){r=await client.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+window.location.pathname}});}
   else r=await client.auth.signInWithPassword({email,password});
   if(r.error)throw r.error;
   if(registering){
    say("Registration successful! Your account details have been submitted. Please check your email and confirm your account before logging in.");
    showNotice("Registration successful. Please confirm your email to activate your account.");
    form.reset();
   }else{
    await refreshSession();document.getElementById("modal").classList.remove("show");
    showNotice("Login successful. Welcome to BioMed CareerHub!");
   }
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
  
  const title=document.getElementById("modalTitle");if(title)new MutationObserver(toggleName).observe(title,{childList:true,subtree:true,characterData:true});
  ["searchBtn"].forEach(id=>document.getElementById(id).addEventListener("click",loadJobs));
  ["keyword","country","jobType"].forEach(id=>document.getElementById(id).addEventListener(id==="keyword"?"keydown":"change",e=>{if(id!=="keyword"||e.key==="Enter")loadJobs();}));
  client.auth.onAuthStateChange(()=>refreshSession());refreshSession().then(loadJobs);
 }
 window.CareerHub={isConfigured:()=>!!configured,refreshJobs:loadJobs,currentUser:()=>user};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();