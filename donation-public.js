const bn=value=>String(value??'').replace(/[0-9]/g,d=>'০১২৩৪৫৬৭৮৯'[Number(d)]);
const make=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=String(text);return node};
async function copyValue(value,button){
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);
    else{const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();if(!document.execCommand('copy'))throw new Error('কপি করা যায়নি');field.remove()}
    const old=button.textContent;button.textContent='কপি হয়েছে';button.disabled=true;setTimeout(()=>{button.textContent=old;button.disabled=false},1400);
  }catch(error){button.textContent='কপি হয়নি';button.title=error?.message||String(error)}
}
function addLine(card,label,value,{copy=false}={}){
  if(value===null||value===undefined||String(value).trim()==='')return;
  const line=make('p','donation-line');const strong=make('strong','',label+' : ');const valueNode=make('span','donation-value',value);line.append(strong,valueNode);
  if(copy){const button=make('button','action donation-copy','কপি করুন');button.type='button';button.addEventListener('click',()=>copyValue(String(value),button));line.appendChild(button)}
  card.appendChild(line);
}
function makeCard(title,description){
  const card=make('article','detailcard donation-card');card.append(make('h3','',title));
  if(description)card.appendChild(make('p','subtle',description));
  return card;
}
function makeSection(title,items,render){
  if(!items.length)return null;
  const section=make('section','donation-section');section.appendChild(make('h2','sectiontitle',title));
  const grid=make('div','detailgrid');items.forEach(item=>grid.appendChild(render(item)));section.appendChild(grid);return section;
}
export async function renderDonationPublicPage(root){
  if(!root)return;
  root.replaceChildren();
  const intro=make('div','accounts-intro','মসজিদের কার্যক্রম ও উন্নয়নে আপনার অনুদান স্বাগত। নিচে প্রকাশিত অনুমোদিত পেমেন্ট তথ্য ব্যবহার করে অনুদান পাঠাতে পারবেন।');
  root.appendChild(intro);
  const cfg=window.SUPABASE_CONFIG||{};
  if(!cfg.url||!cfg.anonKey||cfg.url.includes('YOUR-PROJECT')||cfg.anonKey.includes('YOUR_')){
    root.appendChild(make('p','pending','অনুদানের তথ্য এখনো প্রস্তুত নয়।'));return;
  }
  try{
    const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2');
    const client=createClient(cfg.url,cfg.anonKey,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await client.from('donation_payment_options').select('id,method_type,provider_name,holder_name,holder_role,phone_number,account_number,bank_branch,account_kind,other_details,qr_image_url,sort_order').order('sort_order',{ascending:true}).order('provider_name',{ascending:true});
    if(error)throw error;
    const rows=data||[];
    const bank=rows.filter(x=>x.method_type==='bank');
    const bkash=rows.filter(x=>x.method_type==='bkash');
    const nagad=rows.filter(x=>x.method_type==='nagad');
    const qr=rows.filter(x=>x.method_type==='qr'&&x.qr_image_url).slice(0,1);
    const sections=[
      makeSection('ব্যাংকের মাধ্যমে অনুদান',bank,x=>{const c=makeCard(x.provider_name||'ব্যাংক অ্যাকাউন্ট','ব্যাংক ট্রান্সফারের জন্য নিচের তথ্য ব্যবহার করুন।');addLine(c,'একাউন্ট হোল্ডার',x.holder_name);addLine(c,'একাউন্ট নম্বর',x.account_number,{copy:true});addLine(c,'ব্রাঞ্চ',x.bank_branch);addLine(c,'একাউন্টের ধরন',x.account_kind);addLine(c,'বিবরণ',x.other_details);return c}),
      makeSection('বিকাশের মাধ্যমে অনুদান',bkash,x=>{const c=makeCard(x.provider_name||'বিকাশ','বিকাশ অ্যাপ থেকে Send Money করুন।');addLine(c,'অ্যাকাউন্ট হোল্ডার',x.holder_name);addLine(c,'মোবাইল নম্বর',x.phone_number,{copy:true});addLine(c,'অ্যাকাউন্টের ধরন',x.account_kind||'Personal');addLine(c,'নির্দেশনা',x.other_details);return c}),
      makeSection('নগদের মাধ্যমে অনুদান',nagad,x=>{const c=makeCard(x.provider_name||'নগদ','নগদ অ্যাপ থেকে Send Money করুন।');addLine(c,'অ্যাকাউন্ট হোল্ডার',x.holder_name);addLine(c,'মোবাইল নম্বর',x.phone_number,{copy:true});addLine(c,'অ্যাকাউন্টের ধরন',x.account_kind||'Personal');addLine(c,'নির্দেশনা',x.other_details);return c}),
      makeSection('বাংলা QR কোডের মাধ্যমে অনুদান',qr,x=>{const c=makeCard(x.provider_name||'Bangla QR','সমর্থিত ব্যাংক বা পেমেন্ট অ্যাপ দিয়ে QR কোড স্ক্যান করুন।');const imageUrl=(()=>{try{const u=new URL(x.qr_image_url);return u.protocol==='https:'?u.href:null}catch(_){return null}})();if(imageUrl){const img=make('img','donation-qr-image');img.src=imageUrl;img.alt='মসজিদের অফিসিয়াল অনুদান QR কোড';img.loading='lazy';c.appendChild(img)}addLine(c,'প্রাপক',x.holder_name);addLine(c,'নির্দেশনা',x.other_details);return c})
    ];
    sections.filter(Boolean).forEach(section=>root.appendChild(section));
    if(!sections.some(Boolean))root.appendChild(make('div','pending','অনুদান গ্রহণের ব্যাংক, বিকাশ, নগদ ও QR তথ্য শিগগিরই যুক্ত করা হবে।'));
    const note=make('p','smallnote','লেনদেন সম্পন্ন করার আগে প্রাপকের নাম ও নম্বর মিলিয়ে নিন। টাকা পাঠানোর পর ট্রানজেকশন আইডি সংরক্ষণ করুন।');
    root.appendChild(note);
  }catch(error){
    root.appendChild(make('p','pending','অনুদানের তথ্য লোড করা যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'));
    console.error('Donation payment options:',error);
  }
}
