// Bank and branch selectors updated 2026-11-29
const escape=(value)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const methods=[
 {type:'bkash',label:'বিকাশ',desc:'বিকাশ নম্বর আলাদাভাবে যোগ করুন',provider:'বিকাশ',phone:true},
 {type:'rocket',label:'রকেট',desc:'রকেট নম্বর আলাদাভাবে যোগ করুন',provider:'রকেট',phone:true},
 {type:'nagad',label:'নগদ',desc:'নগদ নম্বর আলাদাভাবে যোগ করুন',provider:'নগদ',phone:true},
 {type:'qr',label:'QR কোড',desc:'প্রতিটি QR কোড আলাদা করে যোগ করুন',provider:'বাংলা QR',qr:true},
 {type:'bank',label:'ব্যাংক একাউন্ট',desc:'প্রতিটি ব্যাংক হিসাব আলাদা করে যোগ করুন',provider:'',bank:true}
];
const fileTypes={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
const bankDatasetUrls=['https://cdn.jsdelivr.net/gh/MdHRShohel/bd-bank-routing@main/data/banks.json','https://raw.githubusercontent.com/MdHRShohel/bd-bank-routing/main/data/banks.json'];
const accountKinds=['সঞ্চয়ী হিসাব (Savings Account)','চলতি হিসাব (Current Account)','স্বল্পমেয়াদি নোটিশ আমানত (SND)','স্থায়ী আমানত (FDR)','ডিপোজিট পেনশন স্কিম (DPS)','মাসিক সঞ্চয় স্কিম (MSS)','মাসিক মুনাফা স্কিম (MBS)','ডাবল বেনিফিট ডিপোজিট স্কিম (DBDS)','ট্রিপল বেনিফিট ডিপোজিট স্কিম (TBDS)','শিক্ষা সঞ্চয় হিসাব (Education Savings)','বিবাহ সঞ্চয় হিসাব (Marriage Savings)','হজ সঞ্চয় হিসাব (Hajj Deposit)','পেনশনার সঞ্চয় হিসাব (Pensioner Savings)','বেতন হিসাব (Salary Account)','শিক্ষার্থী হিসাব (Student Account)','স্কুল ব্যাংকিং হিসাব (School Banking)','বৈদেশিক মুদ্রা হিসাব (Foreign Currency Account)','অনাবাসিক বৈদেশিক মুদ্রা আমানত (NFCD)','অনাবাসিক টাকা হিসাব (NITA)','রপ্তানিকারক রিটেনশন কোটা হিসাব (ERQ)','মুদারাবা সঞ্চয়ী হিসাব (Mudaraba Savings)','মুদারাবা চলতি হিসাব (Mudaraba Current)','মুদারাবা মেয়াদি আমানত (MTDR)','মুদারাবা মাসিক মুনাফা আমানত','মুদারাবা হজ আমানত','মুদারাবা পেনশন স্কিম','অন্যান্য (Other)'];
let bankDirectory=[],bankDirectoryPromise=null;
const defaultIntro='মসজিদের কার্যক্রম ও উন্নয়নে আপনার অনুদান স্বাগত। নিচে প্রকাশিত অনুমোদিত পেমেন্ট তথ্য ব্যবহার করে অনুদান পাঠাতে পারবেন।';
const defaultNotice='লেনদেন সম্পন্ন করার আগে প্রাপকের নাম ও নম্বর মিলিয়ে নিন। টাকা পাঠানোর পর ট্রানজেকশন আইডি সংরক্ষণ করুন।';
export async function renderDonationAdmin({workspace,user,supabase}){
 let rows=[],settings={intro_text:defaultIntro,notice_text:defaultNotice},editing=null,activeType=null;
 workspace.innerHTML='<h2>দান ও অনুদান ব্যবস্থাপনা</h2><p>প্রতিটি পেমেন্ট মাধ্যম আলাদা বিভাগে রাখা হয়েছে। একই মাধ্যমে প্রয়োজনমতো একাধিক নম্বর, QR কোড বা ব্যাংক হিসাব যোগ ও মুছতে পারবেন। এই তথ্য Accounts থেকে সম্পূর্ণ আলাদা।</p><p id="donationAdminError" class="error" hidden></p><section class="panel"><h3>অনুদান পাতার সাধারণ লেখা</h3><form id="donationSettingsForm"><label for="donationIntro">পাতার পরিচিতি</label><textarea id="donationIntro" rows="3"></textarea><label for="donationNotice">অনুদান পাঠানোর আগে সতর্কবার্তা</label><textarea id="donationNotice" rows="3"></textarea><div class="actions"><button type="submit">লেখা সংরক্ষণ</button></div><p id="donationSettingsStatus" class="muted" aria-live="polite"></p></form></section><div id="donationCategories" class="donation-admin-categories"></div><section class="panel" id="donationEditorPanel" hidden><h3 id="donationFormTitle">নতুন পেমেন্ট তথ্য</h3><p id="donationFormHint" class="muted"></p><form id="donationPaymentForm"><div class="formgrid" id="donationProviderFields"><div><label for="donationProvider" id="donationProviderLabel">ব্যাংকের নাম *</label><select id="donationProvider" required><option value="">ব্যাংক নির্বাচন করুন</option></select></div><div><label for="donationHolder">হিসাবধারীর নাম</label><input id="donationHolder" placeholder="হিসাবের মালিকের নাম"></div><div><label for="donationRole">হিসাবধারীর পরিচয়/পদবি</label><input id="donationRole" placeholder="যেমন: মসজিদ কমিটি"></div></div><div id="donationPhoneFields"><label for="donationPhone">মোবাইল নম্বর *</label><input id="donationPhone" inputmode="tel" placeholder="মোবাইল নম্বর"></div><div id="donationBankFields" class="formgrid"><div><label for="donationAccount">ব্যাংক হিসাব নম্বর *</label><input id="donationAccount" placeholder="ব্যাংক অ্যাকাউন্ট নম্বর"></div><div><label for="donationBranch">ব্যাংক শাখা *</label><select id="donationBranch"><option value="">প্রথমে ব্যাংক নির্বাচন করুন</option></select><small class="muted" id="donationBranchHelp">নির্বাচিত ব্যাংকের শাখা এখানে দেখা যাবে।</small></div><div><label for="donationKind">অ্যাকাউন্টের ধরন *</label><select id="donationKind"><option value="">অ্যাকাউন্টের ধরন নির্বাচন করুন</option></select></div></div><div id="donationQrFields"><label for="donationQr">QR কোডের ছবি (সর্বোচ্চ ৮ MB) *</label><input id="donationQr" type="file" accept="image/jpeg,image/png,image/webp"><small class="muted" id="donationQrCurrent"></small></div><label for="donationDetails">অনুদান পাঠানোর নির্দেশনা/অতিরিক্ত তথ্য</label><textarea id="donationDetails" rows="3"></textarea><div class="formgrid"><div><label for="donationSort">প্রদর্শনের ক্রম</label><input id="donationSort" type="number" min="-9999" max="9999" value="0"></div><div><label><input id="donationActive" type="checkbox" checked style="width:auto"> সক্রিয় রাখুন</label><label><input id="donationPublic" type="checkbox" style="width:auto"> ওয়েবসাইটে প্রকাশ করুন</label></div></div><div class="actions"><button type="submit" id="donationSave">সংরক্ষণ</button><button type="button" id="donationCancel" class="secondary">বাতিল</button></div></form></section>';
 const showError=error=>{const el=$('donationAdminError');if(el){el.hidden=false;el.textContent=error?.message||String(error)}};
 const setStatus=(id,value)=>{const el=$(id);if(el)el.textContent=value};
 const method=type=>methods.find(x=>x.type===type);
 function renderCategories(){
  $('donationCategories').innerHTML=methods.map(m=>{const list=rows.filter(r=>r.method_type===m.type);return '<section class="panel donation-admin-category"><div class="actions" style="justify-content:space-between;align-items:center"><div><h3>'+m.label+'</h3><p class="muted">'+m.desc+'</p></div><button type="button" data-add-type="'+m.type+'">+ '+m.label+' যোগ করুন</button></div><div class="donation-admin-list">'+(list.length?list.map(row=>'<article class="detailcard donation-admin-entry"><div class="actions" style="justify-content:space-between"><strong>'+escape(row.provider_name||m.label)+'</strong><span>'+(row.is_active?'সক্রিয়':'নিষ্ক্রিয়')+' · '+(row.is_public?'প্রকাশিত':'খসড়া')+'</span></div>'+(row.holder_name?'<p>হিসাবধারী: '+escape(row.holder_name)+'</p>':'')+(row.phone_number?'<p>মোবাইল: '+escape(row.phone_number)+'</p>':'')+(row.account_number?'<p>হিসাব নম্বর: '+escape(row.account_number)+'</p>':'')+(row.bank_branch?'<p>শাখা: '+escape(row.bank_branch)+'</p>':'')+(row.qr_image_url?'<p>QR কোডের ছবি সংযুক্ত</p>':'')+'<div class="actions"><button type="button" data-edit="'+row.id+'">সম্পাদনা</button><button type="button" data-publish="'+row.id+'">'+(row.is_public?'অপ্রকাশিত করুন':'প্রকাশ করুন')+'</button><button type="button" data-active="'+row.id+'">'+(row.is_active?'বন্ধ করুন':'সক্রিয় করুন')+'</button><button type="button" data-delete="'+row.id+'" class="secondary">মুছুন</button></div></article>').join(''):'<p class="muted">এখনো কোনো তথ্য যোগ করা হয়নি।</p>')+'</div></section>'}).join('');
 }
 function resetEditor(){editing=null;activeType=null;$('donationEditorPanel').hidden=true;$('donationPaymentForm').reset();$('donationSort').value='0';$('donationActive').checked=true;$('donationPublic').checked=false;$('donationQrCurrent').textContent='';}
async function loadBankDirectory(){
 if(bankDirectory.length)return bankDirectory;
 if(!bankDirectoryPromise)bankDirectoryPromise=(async()=>{
  let lastError;
  for(const url of bankDatasetUrls){
   try{
    const response=await fetch(url,{cache:'no-store'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const data=await response.json();
    if(!Array.isArray(data?.banks)||!data.banks.length||!data.banks.every(b=>typeof b.name==='string'&&Array.isArray(b.branches)))throw new Error('ব্যাংক ডেটাসেটের কাঠামো সঠিক নয়।');
    bankDirectory=data.banks.filter(b=>b.payable===true&&Array.isArray(b.branches));
    if(!bankDirectory.length)throw new Error('কোনো ব্যবহারযোগ্য ব্যাংক পাওয়া যায়নি।');
    return bankDirectory;
   }catch(error){lastError=error}
  }
  bankDirectoryPromise=null;
  throw new Error('সব ব্যাংক ও শাখার তালিকা লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন। '+(lastError?.message||''));
 })();
 return bankDirectoryPromise;
}
function fillAccountKinds(row){
 const kindSelect=$('donationKind'),oldKind=row?.account_kind||'';
 kindSelect.innerHTML='<option value="">অ্যাকাউন্টের ধরন নির্বাচন করুন</option>'+accountKinds.map(k=>'<option value="'+escape(k)+'">'+escape(k)+'</option>').join('');
 if(oldKind&&!accountKinds.includes(oldKind))kindSelect.insertAdjacentHTML('beforeend','<option value="'+escape(oldKind)+'">'+escape(oldKind)+' (সংরক্ষিত ধরন)</option>');
 kindSelect.value=oldKind;
}
function fillBankFields(row){
 const bankSelect=$('donationProvider'),branchSelect=$('donationBranch');
 bankSelect.innerHTML='<option value="">ব্যাংক নির্বাচন করুন ('+bankDirectory.length.toLocaleString('bn-BD')+'টি)</option>'+bankDirectory.map(b=>'<option value="'+escape(b.name)+'">'+escape(b.name)+'</option>').join('');
 const bankName=row?.provider_name||'';
 if(bankName&&!bankDirectory.some(b=>b.name===bankName))bankSelect.insertAdjacentHTML('beforeend','<option value="'+escape(bankName)+'">'+escape(bankName)+' (সংরক্ষিত নাম)</option>');
 bankSelect.value=bankName;
 function updateBranches(selected=''){
  const bank=bankDirectory.find(b=>b.name===bankSelect.value);
  const branches=(bank?.branches||[]).slice().sort((a,b)=>a.name.localeCompare(b.name,'en'));
  branchSelect.innerHTML='<option value="">শাখা নির্বাচন করুন ('+branches.length.toLocaleString('bn-BD')+'টি)</option>'+branches.map(br=>{const value=br.name+(br.district?' — '+br.district:'')+' ('+br.routing+')';return '<option value="'+escape(value)+'">'+escape(value)+'</option>'}).join('');
  if(selected&&!branches.some(br=>br.name+(br.district?' — '+br.district:'')+' ('+br.routing+')'===selected))branchSelect.insertAdjacentHTML('beforeend','<option value="'+escape(selected)+'">'+escape(selected)+' (সংরক্ষিত শাখা)</option>');
  branchSelect.value=selected;
  $('donationBranchHelp').textContent=bank?branches.length.toLocaleString('bn-BD')+'টি শাখা পাওয়া গেছে। সব শাখা নাম, জেলা ও রাউটিং নম্বরসহ তালিকায় আছে।':'প্রথমে ব্যাংক নির্বাচন করুন।';
 }
 updateBranches(row?.bank_branch||'');
 bankSelect.onchange=()=>updateBranches('');
}
 async function openEditor(type,row=null){
  const m=method(type);if(!m)return;editing=row;activeType=type;
  $('donationEditorPanel').hidden=false;$('donationFormTitle').textContent=row?m.label+' তথ্য সম্পাদনা':'নতুন '+m.label+' তথ্য যোগ করুন';$('donationFormHint').textContent=m.desc+'। এই ফরমে শুধু '+m.label+'-এর তথ্য যোগ হবে।';
  $('donationProviderFields').firstElementChild.hidden=!m.bank;$('donationPhoneFields').hidden=!m.phone;$('donationBankFields').hidden=!m.bank;$('donationQrFields').hidden=!m.qr;
  $('donationProvider').required=!!m.bank;$('donationPhone').required=!!m.phone;$('donationAccount').required=!!m.bank;$('donationBranch').required=!!m.bank;$('donationKind').required=!!m.bank;
  $('donationProviderLabel').textContent='ব্যাংকের নাম *';if(m.bank){fillAccountKinds(row);$('donationProvider').innerHTML='<option value="">ব্যাংকের তালিকা লোড হচ্ছে…</option>';$('donationBranch').innerHTML='<option value="">শাখার তালিকা লোড হচ্ছে…</option>';$('donationBranchHelp').textContent='বাংলাদেশের সব ব্যাংক ও শাখার তালিকা আনা হচ্ছে।';try{await loadBankDirectory();fillBankFields(row)}catch(error){$('donationProvider').innerHTML='<option value="">ব্যাংক তালিকা লোড হয়নি</option>';$('donationBranch').innerHTML='<option value="">শাখার তালিকা পাওয়া যায়নি</option>';$('donationBranchHelp').textContent='ইন্টারনেট সংযোগ পরীক্ষা করে ফরমটি আবার খুলুন।';showError(error)}}else{$('donationProvider').innerHTML='<option value="">নির্বাচন করুন</option>';$('donationKind').innerHTML='<option value="">নির্বাচন করুন</option>';$('donationBranch').innerHTML='<option value="">নির্বাচন করুন</option>';$('donationProvider').value=row?.provider_name||m.provider;}
  $('donationHolder').value=row?.holder_name||'';$('donationRole').value=row?.holder_role||'';$('donationPhone').value=row?.phone_number||'';$('donationAccount').value=row?.account_number||'';if(!m.bank){$('donationBranch').value='';$('donationKind').value='';}$('donationSort').value=String(row?.sort_order??0);$('donationDetails').value=row?.other_details||'';$('donationActive').checked=row?!!row.is_active:true;$('donationPublic').checked=row?!!row.is_public:false;$('donationQrCurrent').textContent=row?.qr_image_url?'বর্তমান QR ছবি সংরক্ষিত আছে; নতুন ছবি দিলে প্রতিস্থাপন হবে।':'';
  $('donationSave').textContent=row?'পরিবর্তন সংরক্ষণ':m.label+' সংরক্ষণ';$('donationEditorPanel').scrollIntoView({behavior:'smooth',block:'start'});
 }
 async function load(){
  const [{data:paymentData,error:paymentError},{data:settingsData,error:settingsError}]=await Promise.all([supabase.from('site_donation_payment_options').select('*').order('sort_order',{ascending:true}).order('created_at',{ascending:false}),supabase.from('site_donation_settings').select('intro_text,notice_text').eq('id','default').maybeSingle()]);
  if(paymentError)throw paymentError;if(settingsError)throw settingsError;rows=paymentData||[];settings={...settings,...settingsData};$('donationIntro').value=settings.intro_text||'';$('donationNotice').value=settings.notice_text||'';renderCategories();
 }
 $('donationSettingsForm').onsubmit=async e=>{e.preventDefault();try{const payload={id:'default',intro_text:$('donationIntro').value.trim(),notice_text:$('donationNotice').value.trim(),updated_by:user.id,updated_at:new Date().toISOString()};const{error}=await supabase.from('site_donation_settings').upsert(payload,{onConflict:'id'});if(error)throw error;setStatus('donationSettingsStatus','অনুদান পাতার লেখা সংরক্ষিত হয়েছে।')}catch(error){showError(error)}};
 $('donationCategories').onclick=e=>{const b=e.target.closest('button[data-add-type]');if(b)openEditor(b.dataset.addType)};
 $('donationPaymentForm').onsubmit=async e=>{
  e.preventDefault();const save=$('donationSave');save.disabled=true;let uploadedPath=null;
  try{
   const m=method(activeType);if(!m)throw new Error('পেমেন্টের বিভাগ নির্বাচন করুন।');
   const provider=m.qr?'বাংলা QR':(m.bank?$('donationProvider').value.trim():m.provider),phone=$('donationPhone').value.trim(),account=$('donationAccount').value.trim();
   if(m.bank&&!provider)throw new Error('ব্যাংকের নাম নির্বাচন করুন।');if(m.bank&&!$('donationBranch').value)throw new Error('ব্যাংক শাখা নির্বাচন করুন।');if(m.bank&&!$('donationKind').value)throw new Error('অ্যাকাউন্টের ধরন নির্বাচন করুন।');if(m.phone&&!phone)throw new Error(m.label+' নম্বর লিখুন।');if(m.bank&&!account)throw new Error('ব্যাংক হিসাব নম্বর লিখুন।');
   let qrUrl=editing?.qr_image_url||null,qrPath=editing?.qr_storage_path||null;const file=$('donationQr').files?.[0];
   if(file){if(!fileTypes[file.type])throw new Error('শুধু JPG, PNG অথবা WebP QR ছবি আপলোড করুন।');if(file.size>8*1024*1024)throw new Error('QR ছবির আকার ৮ MB-এর বেশি হতে পারবে না।');const path='donation-qr/'+user.id+'/'+crypto.randomUUID()+'.'+fileTypes[file.type];const{error}=await supabase.storage.from('site-media').upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type});if(error)throw error;uploadedPath=path;qrPath=path;qrUrl=supabase.storage.from('site-media').getPublicUrl(path).data.publicUrl;}
   if(m.qr&&!qrUrl)throw new Error('QR কোডের ছবি আপলোড করুন।');
   const payload={method_type:activeType,provider_name:provider,holder_name:$('donationHolder').value.trim(),holder_role:$('donationRole').value.trim(),phone_number:phone,account_number:account,bank_branch:$('donationBranch').value.trim(),account_kind:$('donationKind').value.trim(),other_details:$('donationDetails').value.trim(),qr_image_url:qrUrl,qr_storage_path:qrPath,sort_order:Number($('donationSort').value||0),is_active:$('donationActive').checked,is_public:$('donationPublic').checked,updated_by:user.id,updated_at:new Date().toISOString()};
   const result=editing?await supabase.from('site_donation_payment_options').update(payload).eq('id',editing.id):await supabase.from('site_donation_payment_options').insert({...payload,created_by:user.id});if(result.error)throw result.error;
   if(editing&&uploadedPath&&editing.qr_storage_path&&editing.qr_storage_path!==uploadedPath){const{error}=await supabase.storage.from('site-media').remove([editing.qr_storage_path]);if(error)console.warn('Old QR cleanup failed',error)}
   resetEditor();await load();
  }catch(error){if(uploadedPath)await supabase.storage.from('site-media').remove([uploadedPath]);showError(error)}finally{save.disabled=false}
 };
 $('donationCancel').onclick=resetEditor;
 $('donationCategories').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b||b.dataset.addType)return;
  const row=rows.find(x=>x.id===b.dataset.edit||x.id===b.dataset.publish||x.id===b.dataset.active||x.id===b.dataset.delete);if(!row)return;
  try{
   if(b.dataset.edit){openEditor(row.method_type,row);return}
   if(b.dataset.delete){if(!confirm('এই '+(method(row.method_type)?.label||'পেমেন্ট')+' তথ্যটি স্থায়ীভাবে মুছবেন?'))return;const{error}=await supabase.from('site_donation_payment_options').delete().eq('id',row.id);if(error)throw error;if(row.qr_storage_path){const{error:storageError}=await supabase.storage.from('site-media').remove([row.qr_storage_path]);if(storageError)console.warn('QR cleanup failed',storageError)}}
   else{const patch=b.dataset.publish?{is_public:!row.is_public}:{is_active:!row.is_active};patch.updated_by=user.id;patch.updated_at=new Date().toISOString();const{error}=await supabase.from('site_donation_payment_options').update(patch).eq('id',row.id);if(error)throw error}
   await load();
  }catch(error){showError(error)}
 });
 try{await load()}catch(error){showError(error);$('donationCategories').textContent='পেমেন্ট তথ্য লোড করা যায়নি।'}
}
