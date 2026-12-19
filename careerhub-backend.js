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
  <p>Upload your existing resume first. CareerHub will read the PDF and suggest profile details; review and correct them before saving.</p>
  <div class="profile-card" id="careerhubResumeFirst"><h3>1. Upload Resume & Auto-Fill Profile</h3>
   <p>PDF only · Maximum 5 MB. Your CV is stored privately. Auto-filled details are suggestions, so please verify accuracy.</p>
   <div class="profile-actions"><input type="file" id="careerhubProfileCV" accept="application/pdf"><button type="button" id="careerhubUploadProfileCV" class="btn primary">Upload Resume & Auto-Fill Details</button><button type="button" id="careerhubViewCV" class="btn outline" style="display:none">View Current Resume</button></div>
   <p id="careerhubResumeStatus" class="profile-status" aria-live="polite"></p>
  </div>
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
  <div class="profile-card"><h3>8. Job Preferences</h3><form><label class="wide">Preferred Job Countries<textarea id="careerhubPreferredCountries" placeholder="Uganda, UAE, Saudi Arabia, India..."></textarea></label></form>
   <div class="profile-actions"><button type="button" id="careerhubSaveProfile" class="btn primary">Save All Profile Details</button></div>
  </div>
  <div class="profile-card" id="careerhubAtsBuilder"><h3>9. ATS Resume Score & Professional Resume Builder</h3>
   <p>Get an estimated ATS-readiness score from your profile. Add a target job description for a more relevant keyword-match estimate. No score can guarantee selection.</p>
   <label>Target job description (optional)<textarea id="careerhubTargetJob" placeholder="Paste the Biomedical Engineer job description here to check relevant skills and keywords..."></textarea></label>
   <div class="profile-actions"><button type="button" id="careerhubCheckATS" class="btn outline">Check ATS Score</button><button type="button" id="careerhubBuildResume" class="btn primary">Build Professional Resume</button></div>
   <div id="careerhubAtsResult" class="profile-status" aria-live="polite"></div>
   <div id="careerhubResumePreview" style="margin-top:16px"></div>
  </div><p id="careerhubProfileStatus" class="profile-status" aria-live="polite"></p>`;
  document.querySelector("footer").before(section);
  document.getElementById("careerhubBack").addEventListener("click",()=>{section.style.display="none";document.querySelector("main").style.display="";});
  document.getElementById("careerhubSaveProfile").addEventListener("click",saveProfile);
  document.getElementById("careerhubUploadProfileCV").addEventListener("click",uploadProfileCV);
  document.getElementById("careerhubViewCV").addEventListener("click",viewCV);
  document.getElementById("careerhubUploadAvatar").addEventListener("click",uploadAvatar);
  document.getElementById("careerhubCheckATS").addEventListener("click",checkATS);
  document.getElementById("careerhubBuildResume").addEventListener("click",buildProfessionalResume);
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
   const saved=await client.from("profiles").upsert({id:user.id,profile_photo_path:path},{onConflict:"id"});
   if(saved.error)throw saved.error;
   window.careerhubAvatarPath=path;
   const signed=await client.storage.from("candidate-avatars").createSignedUrl(path,3600);
   if(!signed.error)document.getElementById("careerhubAvatarPreview").src=signed.data.signedUrl;
   profileStatus("Profile photo uploaded successfully.");showNotice("Profile photo uploaded successfully.");
  }catch(e){profileStatus(e.message||"Photo upload failed.");}
 }
 async function loadPdfJs(){
  if(window.pdfjsLib)return window.pdfjsLib;
  await new Promise((resolve,reject)=>{
   const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";s.onload=resolve;s.onerror=()=>reject(new Error("Could not load the PDF reader. Check your internet connection and try again."));document.head.appendChild(s);
  });
  if(!window.pdfjsLib)throw new Error("PDF reader could not start.");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  return window.pdfjsLib;
 }
 async function extractResumeText(file){
  const pdfjs=await loadPdfJs(),bytes=await file.arrayBuffer(),pdf=await pdfjs.getDocument({data:bytes}).promise;
  let textParts=[];
  for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p),content=await page.getTextContent();textParts.push(content.items.map(x=>x.str+(x.hasEOL?"\n":" ")).join("").trim());}
  return textParts.join("\n").replace(/[ \t]+/g," ").trim();
 }
 function fillIfBlank(form,key,value){
  const el=form.elements[key];if(el&&value&&!el.value.trim())el.value=value.trim();
 }
 function autoFillFromResume(raw){
  const t=raw.replace(/\r/g,"\n"),form=document.getElementById("careerhubProfileForm");
  const email=(t.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0];
  const phone=(t.match(/(?:\+?\d[\d ()-]{7,}\d)/)||[])[0];
  const linkedin=(t.match(/https?:\/\/(?:www\.)?linkedin\.com\/[\w\-/%?=.&]+/i)||[])[0];
  const lines=t.split(/\n|\s{2,}/).map(x=>x.trim()).filter(Boolean);
  const nameLine=lines.slice(0,8).find(x=>/^[A-Za-z][A-Za-z .'-]{3,48}$/.test(x)&&!/(resume|curriculum|vitae|biomedical|engineer|profile)/i.test(x));
  fillIfBlank(form,"full_name",nameLine);
  fillIfBlank(form,"phone",phone);
  fillIfBlank(form,"linkedin_url",linkedin);
  const degree=(t.match(/\b(Ph\.?D\.?|M\.?Sc\.?|B\.?Sc\.?|B\.?E\.?|B\.?Tech\.?|M\.?Tech\.?|Diploma(?:\s+in\s+[A-Za-z ]{2,35})?)\b[^\n]{0,90}/i)||[])[0];
  fillIfBlank(form,"qualification",degree);
  const year=(t.match(/\b(19[89]\d|20[0-3]\d)\b/)||[])[0];
  fillIfBlank(form,"graduation_year",year);
  const skillsSection=(t.match(/(?:technical\s+skills|key\s+skills|skills)[:\s]+([\s\S]{0,700})/i)||[])[1];
  if(skillsSection&&!document.getElementById("careerhubSkills").value.trim())document.getElementById("careerhubSkills").value=skillsSection.split(/\n(?=[A-Z][A-Za-z ]{2,30}:)/)[0].slice(0,650).replace(/[•▪●]/g,",").trim();
  const expSection=(t.match(/(?:work\s+experience|professional\s+experience|employment\s+history)[:\s]+([\s\S]{0,1800}?)(?=\n\s*(?:education|academic|skills|certifications|training)\b|$)/i)||[])[1];
  if(expSection&&!document.getElementById("careerhubWorkExperience").value.trim())document.getElementById("careerhubWorkExperience").value=expSection.slice(0,1600).trim();
  const eduSection=(t.match(/(?:education|academic\s+qualification)[:\s]+([\s\S]{0,900}?)(?=\n\s*(?:skills|experience|certifications|projects)\b|$)/i)||[])[1];
  if(eduSection&&!form.elements.institution.value.trim()){const inst=eduSection.split("\n").map(x=>x.trim()).find(x=>x.length>5&&x.length<120);fillIfBlank(form,"institution",inst);}
  const certSection=(t.match(/(?:certifications|certificates)[:\s]+([\s\S]{0,800}?)(?=\n\s*(?:skills|experience|education|projects)\b|$)/i)||[])[1];
  if(certSection&&!document.getElementById("careerhubCertifications").value.trim())document.getElementById("careerhubCertifications").value=certSection.trim().slice(0,750);
  return {email,characters:raw.length};
 }
 async function uploadProfileCV(){
  const status=document.getElementById("careerhubResumeStatus");
  try{
   const file=document.getElementById("careerhubProfileCV").files[0];
   if(!file||file.type!=="application/pdf"||file.size>5242880)throw new Error("Choose a text-based PDF resume smaller than 5 MB.");
   status.textContent="Reading your resume and suggesting profile details...";
   const raw=await extractResumeText(file);
   if(raw.length<80)throw new Error("No readable text found. This may be a scanned PDF; please use a text-based PDF or type the details manually.");
   const extracted=autoFillFromResume(raw);
   const path=user.id+"/cv-"+Date.now()+".pdf";
   const up=await client.storage.from("candidate-cvs").upload(path,file,{contentType:"application/pdf"});
   if(up.error)throw up.error;
   const saved=await client.from("profiles").upsert({id:user.id,cv_path:path},{onConflict:"id"});
   if(saved.error)throw saved.error;
   window.careerhubCvPath=path;document.getElementById("careerhubViewCV").style.display="inline-block";
   status.textContent="Resume uploaded. We filled the profile fields we could identify. Please review every field and complete anything missing, then click Save All Profile Details.";
   showNotice("Resume uploaded and profile suggestions filled. Please review and save.");
   profileStatus("Resume attached. Review the auto-filled fields before saving.");
   window.careerhubResumeText=raw;
  }catch(e){status.textContent=e.message||"Resume upload or reading failed.";}
 }
 function profileData(){
  const f=document.getElementById("careerhubProfileForm");
  const get=k=>f.elements[k]?f.elements[k].value.trim():"";
  return {name:get("full_name"),phone:get("phone"),country:get("country"),city:get("city"),address:get("address"),headline:get("headline"),qualification:get("qualification"),institution:get("institution"),graduation:get("graduation_year"),experience:get("experience_years"),employer:get("current_employer"),linkedin:get("linkedin_url"),work:document.getElementById("careerhubWorkExperience").value.trim(),internship:document.getElementById("careerhubInternships").value.trim(),workshops:document.getElementById("careerhubWorkshops").value.trim(),certifications:document.getElementById("careerhubCertifications").value.trim(),skills:document.getElementById("careerhubSkills").value.trim(),countries:document.getElementById("careerhubPreferredCountries").value.trim()};
 }
 function checkATS(){
  const d=profileData(),jd=document.getElementById("careerhubTargetJob").value.toLowerCase();
  const checks=[["Full name",!!d.name,5],["Contact number",!!d.phone,5],["Professional headline",!!d.headline,8],["Qualification",!!d.qualification,10],["Education institution",!!d.institution,5],["Graduation year",!!d.graduation,3],["Work experience",!!d.work,15],["Technical skills",!!d.skills,15],["Certifications / training",!!(d.certifications||d.workshops),7],["Internship details",!!d.internship,5],["LinkedIn URL",!!d.linkedin,4],["Location",!!(d.city||d.country),5],["CV attached",!!window.careerhubCvPath,8],["Target job description",!!jd,5]];
  let score=checks.reduce((n,x)=>n+(x[1]?x[2]:0),0);
  const missing=checks.filter(x=>!x[1]).map(x=>x[0]);
  let matched=[],missingKeywords=[];
  if(jd){
   const skills=d.skills.toLowerCase().split(/[,;\n|]+/).map(x=>x.trim()).filter(x=>x.length>2);
   matched=skills.filter(x=>jd.includes(x));const words=[...new Set((jd.match(/[a-z][a-z+#.-]{3,}/g)||[]).filter(x=>!["with","that","this","from","will","your","have","work","years","required","experience","candidate","should","about","their","team","role"].includes(x)))];
   const profileText=[d.headline,d.qualification,d.work,d.skills,d.certifications,d.internship].join(" ").toLowerCase();
   missingKeywords=words.filter(x=>!profileText.includes(x)).slice(0,12);
   if(skills.length)score=Math.min(100,Math.round(score*0.85+Math.min(100,matched.length/Math.max(1,skills.length)*100)*0.15));
  }
  const el=document.getElementById("careerhubAtsResult");
  el.innerHTML="<b>Estimated ATS readiness: "+score+"/100</b><p>"+(score>=85?"Strong profile structure. Tailor it to each job before applying.": "Improve the missing sections below to strengthen your resume.")+"</p>"+(missing.length?"<p><b>Complete these details:</b> "+esc(missing.join(", "))+"</p>":"<p>All main profile sections are filled.</p>")+(jd?"<p><b>Skills matching job description:</b> "+(matched.length?esc(matched.join(", ")):"No exact matches detected")+"</p>"+(missingKeywords.length?"<p><b>Review these job-description keywords and add only those that honestly match your experience:</b> "+esc(missingKeywords.join(", "))+"</p>":""):"<p>Add a target job description to include keyword matching in this estimate.</p>")+"<small>Estimate only; actual ATS results vary by employer software, job description and document parsing. Never add skills or experience you do not have.</small>";
 }
 function buildProfessionalResume(){
  const d=profileData(),el=document.getElementById("careerhubResumePreview");
  if(!d.name&&!d.qualification&&!d.work&&!d.skills){el.textContent="Please complete your profile details first.";return;}
  const section=(title,body)=>body?'<section><h2>'+title+'</h2><p>'+esc(body).replace(/\n/g,"<br>")+'</p></section>':"";
  const contact=[user&&user.email,d.phone,[d.city,d.country].filter(Boolean).join(", "),d.linkedin].filter(Boolean).join(" | ");
  const html='<!doctype html><html><head><meta charset="utf-8"><title>'+esc(d.name||"Professional Resume")+'</title><style>body{font:11pt Arial,sans-serif;color:#222;max-width:800px;margin:35px auto;line-height:1.45}h1{font-size:24pt;margin:0;color:#17365d}h2{font-size:12pt;color:#17365d;border-bottom:1px solid #789;padding-bottom:4px;margin:18px 0 6px}p{margin:4px 0;white-space:normal}.headline{font-size:13pt;font-weight:bold;margin:4px 0}.contact{color:#444;font-size:9.5pt}section{break-inside:avoid}@media print{body{margin:16mm}}</style></head><body><h1>'+esc(d.name||"Candidate Name")+'</h1><div class="headline">'+esc(d.headline||"")+'</div><p class="contact">'+esc(contact)+'</p>'+section("PROFESSIONAL SUMMARY",[d.headline,d.qualification,d.experience?d.experience+" years of experience":"",d.employer?"Current / recent employer: "+d.employer:"",d.skills?"Core skills: "+d.skills:""].filter(Boolean).join(" | "))+section("WORK EXPERIENCE",d.work+(d.address?"\nLocation: "+d.address:""))+section("EDUCATION",d.qualification+(d.institution?" | "+d.institution:"")+(d.graduation?" | "+d.graduation:""))+section("TECHNICAL SKILLS",d.skills)+section("INTERNSHIP EXPERIENCE",d.internship)+section("CERTIFICATIONS",d.certifications)+section("WORKSHOPS & TRAINING",d.workshops)+'</body></html>';
  el.innerHTML='<p><b>Resume preview is ready.</b> Use the button to open a print-ready version, then choose Save as PDF.</p><button type="button" class="btn primary" id="careerhubPrintResume">Open / Download Resume PDF</button>';
  document.getElementById("careerhubPrintResume").onclick=()=>{const w=window.open("","_blank");if(!w){alert("Please allow pop-ups to open your resume.");return;}w.document.open();w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),400);};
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
 function bindNavigationAndAccountUI(){
  const modal=document.getElementById("modal");
  const title=document.getElementById("modalTitle");
  const desc=document.getElementById("modalDesc");
  const submit=document.getElementById("accountSubmit");
  const message=document.getElementById("accountMsg");

  // Bind Login/Register independently of Supabase so the controls always respond.
  document.querySelectorAll("[data-open]").forEach(button=>{
   button.addEventListener("click",event=>{
    event.preventDefault();
    const registering=button.dataset.open==="register";
    if(title)title.textContent=registering?"Create your account":"Welcome back";
    if(desc)desc.textContent=registering?"Register with your email address and create a password.":"Sign in to manage your career profile.";
    if(submit)submit.textContent=registering?"Register":"Login";
    if(message)message.textContent=registering?"Use a valid email address and a password of at least 6 characters.":"Enter your registered email address and password.";
    if(modal)modal.classList.add("show");
   });
  });

  const close=document.getElementById("closeModal");
  if(close)close.addEventListener("click",()=>modal&&modal.classList.remove("show"));
  if(modal)modal.addEventListener("click",event=>{
   if(event.target===modal)modal.classList.remove("show");
  });
  document.addEventListener("keydown",event=>{
   if(event.key==="Escape"&&modal)modal.classList.remove("show");
  });

  const menu=document.getElementById("menuToggle");
  const nav=document.getElementById("mainNav");
  if(menu&&nav){
   menu.setAttribute("aria-expanded","false");
   menu.addEventListener("click",event=>{
    event.preventDefault();
    const isOpen=nav.classList.toggle("open");
    menu.setAttribute("aria-expanded",String(isOpen));
   });
   nav.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded","false");
   }));
  }
 }
 function start(){
  bindNavigationAndAccountUI();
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