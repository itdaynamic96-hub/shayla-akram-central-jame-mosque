import { PAYMENT_LOGOS } from './payment-logos.js?v=20261130-official-assets3';
// Bank and branch selectors updated 2026-11-29
const escape=(value)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const paymentLogos=PAYMENT_LOGOS;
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
const defaultContent={
 hero_kicker:'আপনার সহযোগিতা · আমাদের সম্মিলিত অঙ্গীকার',hero_title:'আপনার অনুদানে সমৃদ্ধ হোক আমাদের মসজিদ',hero_button:'এখনই অনুদান দিন ↓',hero_chips:['মসজিদের উন্নয়ন','বিদ্যুৎ ও আলোকসজ্জা','পানি ও পরিচ্ছন্নতা','সুযোগ-সুবিধা','সাধারণ অনুদান'],
 verse_kicker:'পবিত্র কুরআনের অনুপ্রেরণা',verse_arabic:'مَثَلُ الَّذِينَ يُنْفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ',verse_text:'যারা আল্লাহর পথে নিজেদের সম্পদ ব্যয় করে, তাদের উপমা একটি শস্যবীজের মতো, যা সাতটি শীষ উৎপন্ন করে; প্রতিটি শীষে থাকে একশত দানা।',verse_source:'সূরা আল-বাকারা · আয়াত ২৬১ (অর্থের ভাবানুবাদ)',
 amount_kicker:'আপনার সামর্থ্য অনুযায়ী',amount_title:'অনুদানের পরিমাণ বেছে নিন',amount_description:'একটি নির্ধারিত পরিমাণ নির্বাচন করুন অথবা নিজের পরিমাণ লিখুন। নির্বাচিত অঙ্কটি লেনদেনের তথ্য ফর্মে বসবে; পেমেন্ট আপনার নির্বাচিত ব্যাংক বা মোবাইল ব্যাংকিং অ্যাপে নিজে সম্পন্ন করবেন।',amount_presets:[100,500,1000,2000,5000,10000],amount_custom_label:'অথবা নিজের পরিমাণ লিখুন (টাকা)',amount_custom_placeholder:'যেমন: ৭৫০',amount_copy_label:'নির্বাচিত পরিমাণ কপি করুন',
 impact_kicker:'আপনার আন্তরিকতাই বড়',impact_title:'আপনার সহযোগিতায় এগিয়ে যাবে কল্যাণের কাজ',impact_description:'দান শুধু অর্থের পরিমাণ নয়—এটি মানুষের পাশে দাঁড়ানোর সদিচ্ছা। আপনার সামর্থ্য অনুযায়ী সহযোগিতা মসজিদের প্রয়োজনীয় কাজে সহায়ক হতে পারে।',impact_items:[{icon:'✦',title:'সামর্থ্য অনুযায়ী দান',description:'ছোট বা বড়—প্রতিটি আন্তরিক সহযোগিতাই মূল্যবান।'},{icon:'✓',title:'দায়িত্বশীল ব্যবহার',description:'অনুদান অনুমোদিত প্রয়োজন ও কর্তৃপক্ষের তত্ত্বাবধানে ব্যবহারের জন্য।'},{icon:'♡',title:'সম্মিলিত কল্যাণ',description:'মুসল্লিদের জন্য সুন্দর ও পরিচ্ছন্ন পরিবেশ গড়ে তুলতে পাশে থাকুন।'}],impact_button:'পরবর্তী ধাপ দেখুন →',
 payment_kicker:'সহজ · নিরাপদ · যাচাইকৃত',payment_title:'আপনার পছন্দের মাধ্যমে অনুদান পাঠান',payment_description:'নিচে প্রকাশিত পেমেন্ট তথ্য থেকে পছন্দের মাধ্যম নির্বাচন করুন। টাকা পাঠানোর আগে প্রাপকের নাম ও নম্বর মিলিয়ে নিন.',method_chooser_kicker:'সহজ · পরিচিত · সুবিধাজনক',method_chooser_title:'আপনার পছন্দের পেমেন্ট মাধ্যম',method_chooser_description:'নিচে প্রকাশিত সক্রিয় মাধ্যমগুলো থেকে নির্বাচন করুন। শুধু কর্তৃপক্ষের যুক্ত করা যাচাইকৃত তথ্যই দেখানো হবে.',
 bkash_description:'বিকাশ অ্যাপ থেকে Send Money করুন।',nagad_description:'নগদ অ্যাপ থেকে Send Money করুন।',rocket_description:'রকেট অ্যাপ থেকে Send Money করুন।',bank_description:'ব্যাংক ট্রান্সফারের জন্য নিচের তথ্য ব্যবহার করুন।',qr_description:'সমর্থিত ব্যাংক বা পেমেন্ট অ্যাপ দিয়ে QR কোড স্ক্যান করুন।',method_bkash_label:'বিকাশ',method_bkash_subtitle:'মোবাইল ব্যাংকিং',method_nagad_label:'নগদ',method_nagad_subtitle:'মোবাইল ব্যাংকিং',method_rocket_label:'রকেট',method_rocket_subtitle:'মোবাইল ব্যাংকিং',method_bank_label:'ব্যাংক',method_bank_subtitle:'ব্যাংক ট্রান্সফার',method_qr_label:'বাংলা QR',method_qr_subtitle:'QR স্ক্যান',bkash_section_title:'বিকাশের মাধ্যমে অনুদান',nagad_section_title:'নগদের মাধ্যমে অনুদান',rocket_section_title:'রকেটের মাধ্যমে অনুদান',bank_section_title:'ব্যাংকের মাধ্যমে অনুদান',qr_section_title:'বাংলা QR কোডের মাধ্যমে অনুদান',
 notice_title:'লেনদেনের আগে নিরাপত্তা নিশ্চিত করুন',submission_kicker:'লেনদেনের তথ্য যাচাই',submission_donor_label:'দাতার নাম',submission_phone_label:'মোবাইল নম্বর (ঐচ্ছিক)',submission_amount_label:'অনুদানের পরিমাণ (টাকা)',submission_fund_label:'অনুদানের খাত',submission_method_label:'যে মাধ্যমে টাকা পাঠিয়েছেন',submission_transaction_label:'ট্রানজেকশন আইডি',submission_note_label:'অতিরিক্ত তথ্য (ঐচ্ছিক)',payment_holder_label:'অ্যাকাউন্ট হোল্ডার',payment_phone_label:'মোবাইল নম্বর',payment_account_label:'একাউন্ট নম্বর',payment_branch_label:'ব্রাঞ্চ',payment_account_kind_label:'একাউন্টের ধরন',payment_recipient_label:'প্রাপক',payment_instruction_label:'নির্দেশনা',payment_details_label:'বিবরণ',report_kicker:'আস্থা ও জবাবদিহি',report_title:'স্বচ্ছতাই আমাদের অঙ্গীকার',report_description:'প্রকৃত আয়-ব্যয়, অনুদানের হিসাব ও প্রকল্পের অগ্রগতি যাচাই এবং কর্তৃপক্ষের অনুমোদনের পর প্রকাশ করা হবে।',report_items:[{icon:'✓',title:'যাচাইকৃত তথ্য',description:'অনুমোদিত হিসাব প্রকাশ'},{icon:'▤',title:'প্রকল্পভিত্তিক বিবরণ',description:'কাজের অগ্রগতি ও ব্যয়ের তথ্য'},{icon:'♡',title:'গোপনীয়তার সম্মান',description:'অনুমতি ছাড়া দাতার নাম প্রকাশ নয়'}],
 thanks_icon:'✦',thanks_title:'প্রতিটি সহযোগিতার জন্য আন্তরিক কৃতজ্ঞতা',thanks_body:'আপনার দান ছোট বা বড়—প্রতিটি আন্তরিক সহযোগিতাই মূল্যবান। আল্লাহ তাআলা সকল দাতার দান কবুল করুন এবং উত্তম প্রতিদান দান করুন। আমিন।',transparency_note:'স্বচ্ছতার প্রতিশ্রুতি: যাচাইকৃত আয়-ব্যয় ও প্রকল্পের অগ্রগতির তথ্য কর্তৃপক্ষ অনুমোদন করে প্রকাশ করলে তবেই তা এখানে দেখানো হবে। কোনো অনুমানভিত্তিক সংগ্রহের পরিমাণ বা দাতার ব্যক্তিগত তথ্য প্রকাশ করা হয় না।',floating_cta:'দান করুন ↓',
 submission_title:'অনুদানের তথ্য জমা দিন',submission_description:'পেমেন্ট সম্পন্ন করার পর টাকার পরিমাণ, অনুদানের খাত ও ট্রানজেকশন আইডি জমা দিন। কর্তৃপক্ষ যাচাই করে অনুমোদন বা বাতিল করবেন।',submission_button:'যাচাইয়ের জন্য জমা দিন',
 hero_image_url:'',theme_primary:'#0b3527',theme_accent:'#d9b45d',theme_background:'#f5f2e8',section_order:['verse','giving','payment','submission','notice','report','transparency','thanks'],sections:{purpose:false,verse:true,giving:true,payment:true,submission:true,notice:true,report:true,transparency:true,faq:true,thanks:true,floating_cta:true}
};
const pageFields=[
 ['hero_kicker','হিরো: উপশিরোনাম','text'],['hero_title','হিরো: প্রধান শিরোনাম','text'],['hero_button','হিরো: বাটনের লেখা','text'],['hero_image_url','হিরো: ব্যাকগ্রাউন্ড ছবির HTTPS URL','url'],['hero_chips','হিরো: ছোট ট্যাগ (প্রতি লাইনে একটি)','lines'],
 
 ['verse_kicker','কুরআনের অংশ: উপশিরোনাম','text'],['verse_arabic','কুরআনের অংশ: আরবি পাঠ','textarea'],['verse_text','কুরআনের অংশ: বাংলা অর্থ/অনুবাদ','textarea'],['verse_source','কুরআনের অংশ: সূরা ও আয়াতের সূত্র','text'],
 ['amount_kicker','পরিমাণ: উপশিরোনাম','text'],['amount_title','পরিমাণ: শিরোনাম','text'],['amount_description','পরিমাণ: নির্দেশনা','textarea'],['amount_presets','পরিমাণ: নির্ধারিত অঙ্ক (কমা দিয়ে)','numbers'],['amount_custom_label','নিজের অঙ্ক: লেবেল','text'],['amount_custom_placeholder','নিজের অঙ্ক: Placeholder','text'],['amount_copy_label','পরিমাণ কপি: বাটন','text'],
 ['impact_kicker','সহযোগিতার প্রভাব: উপশিরোনাম','text'],['impact_title','সহযোগিতার প্রভাব: শিরোনাম','text'],['impact_description','সহযোগিতার প্রভাব: বিবরণ','textarea'],['impact_items','প্রভাব কার্ড: প্রতি লাইনে icon | title | description','records3'],['impact_button','প্রভাব: পরবর্তী ধাপ বাটন','text'],
 ['payment_kicker','পেমেন্ট: উপশিরোনাম','text'],['payment_title','পেমেন্ট: শিরোনাম','text'],['payment_description','পেমেন্ট: পরিচিতি','textarea'],['method_chooser_kicker','পেমেন্ট মাধ্যম বাছাই: উপশিরোনাম','text'],['method_chooser_title','পেমেন্ট মাধ্যম বাছাই: শিরোনাম','text'],['method_chooser_description','পেমেন্ট মাধ্যম বাছাই: বিবরণ','textarea'],
 ['bkash_description','বিকাশ কার্ডের নির্দেশনা','text'],['nagad_description','নগদ কার্ডের নির্দেশনা','text'],['rocket_description','রকেট কার্ডের নির্দেশনা','text'],['bank_description','ব্যাংক কার্ডের নির্দেশনা','text'],['qr_description','QR কার্ডের নির্দেশনা','text'],['method_bkash_label','বিকাশ: বাটনের নাম','text'],['method_bkash_subtitle','বিকাশ: ছোট পরিচয়','text'],['method_nagad_label','নগদ: বাটনের নাম','text'],['method_nagad_subtitle','নগদ: ছোট পরিচয়','text'],['method_rocket_label','রকেট: বাটনের নাম','text'],['method_rocket_subtitle','রকেট: ছোট পরিচয়','text'],['method_bank_label','ব্যাংক: বাটনের নাম','text'],['method_bank_subtitle','ব্যাংক: ছোট পরিচয়','text'],['method_qr_label','QR: বাটনের নাম','text'],['method_qr_subtitle','QR: ছোট পরিচয়','text'],['bkash_section_title','বিকাশ: বিস্তারিত সেকশনের শিরোনাম','text'],['nagad_section_title','নগদ: বিস্তারিত সেকশনের শিরোনাম','text'],['rocket_section_title','রকেট: বিস্তারিত সেকশনের শিরোনাম','text'],['bank_section_title','ব্যাংক: বিস্তারিত সেকশনের শিরোনাম','text'],['qr_section_title','QR: বিস্তারিত সেকশনের শিরোনাম','text'],
 ['submission_title','লেনদেন জমা ফর্ম: শিরোনাম','text'],['submission_description','লেনদেন জমা ফর্ম: নির্দেশনা','textarea'],['submission_button','লেনদেন জমা ফর্ম: বাটন','text'],
 ['submission_kicker','লেনদেন জমা ফর্ম: উপশিরোনাম','text'],['submission_donor_label','লেনদেন জমা ফর্ম: দাতার নামের লেবেল','text'],['submission_phone_label','লেনদেন জমা ফর্ম: ফোনের লেবেল','text'],['submission_amount_label','লেনদেন জমা ফর্ম: অঙ্কের লেবেল','text'],['submission_method_label','লেনদেন জমা ফর্ম: মাধ্যমের লেবেল','text'],['submission_transaction_label','লেনদেন জমা ফর্ম: ট্রানজেকশন লেবেল','text'],['submission_note_label','লেনদেন জমা ফর্ম: নোটের লেবেল','text'],['payment_holder_label','পেমেন্ট তথ্য: হিসাবধারীর লেবেল','text'],['payment_phone_label','পেমেন্ট তথ্য: মোবাইল নম্বরের লেবেল','text'],['payment_account_label','পেমেন্ট তথ্য: হিসাব নম্বরের লেবেল','text'],['payment_branch_label','পেমেন্ট তথ্য: শাখার লেবেল','text'],['payment_account_kind_label','পেমেন্ট তথ্য: হিসাবের ধরনের লেবেল','text'],['payment_recipient_label','পেমেন্ট তথ্য: প্রাপকের লেবেল','text'],['payment_instruction_label','পেমেন্ট তথ্য: নির্দেশনার লেবেল','text'],['payment_details_label','পেমেন্ট তথ্য: বিবরণের লেবেল','text'],['notice_title','নিরাপত্তা সতর্কবার্তার শিরোনাম','text'],['report_kicker','স্বচ্ছতা: উপশিরোনাম','text'],['report_title','স্বচ্ছতা: শিরোনাম','text'],['report_description','স্বচ্ছতা: বিবরণ','textarea'],['report_items','স্বচ্ছতা কার্ড: প্রতি লাইনে icon | title | description','records3'],
 ['transparency_note','স্বচ্ছতা: নিচের প্রতিশ্রুতির লেখা','textarea'],['thanks_icon','কৃতজ্ঞতা: আইকন','text'],['thanks_title','কৃতজ্ঞতা: শিরোনাম','text'],['thanks_body','কৃতজ্ঞতা: বিবরণ','textarea'],['floating_cta','ভাসমান বাটনের লেখা','text'],
 ['theme_primary','প্রধান রং','color'],['theme_accent','অ্যাকসেন্ট/গোল্ড রং','color'],['theme_background','পেজের ব্যাকগ্রাউন্ড রং','color'],['section_order','সেকশনের ক্রম (প্রতি লাইনে verse, giving, payment, submission, notice, report, thanks)','lines']
];
const sectionLabels={verse:'কুরআনের অনুপ্রেরণা',giving:'পরিমাণ ও প্রভাব',payment:'পেমেন্ট মাধ্যম',submission:'লেনদেন জমা ফর্ম',notice:'নিরাপত্তা সতর্কবার্তা',report:'স্বচ্ছতা',transparency:'স্বচ্ছতার প্রতিশ্রুতি',thanks:'কৃতজ্ঞতা',floating_cta:'ভাসমান দান বাটন'};
export async function renderDonationAdmin({workspace,user,supabase}){
 let rows=[],submissions=[],settings={intro_text:defaultIntro,notice_text:defaultNotice,content_config:defaultContent},content={...defaultContent},editing=null,activeType=null;
 workspace.innerHTML='<h2>দান ও অনুদান ব্যবস্থাপনা</h2><p>প্রতিটি পেমেন্ট মাধ্যম আলাদা বিভাগে রাখা হয়েছে। একই মাধ্যমে প্রয়োজনমতো একাধিক নম্বর, QR কোড বা ব্যাংক হিসাব যোগ ও মুছতে পারবেন। এই তথ্য Accounts থেকে সম্পূর্ণ আলাদা।</p><p id="donationAdminError" class="error" hidden></p><section class="panel donation-page-builder"><h3>নতুন দান পেজ — সম্পূর্ণ পেজ এডিটর</h3><p class="muted">নিচের প্রতিটি অংশের লেখা, কার্ড, অঙ্ক, রং, ছবি, ক্রম এবং প্রদর্শন নিয়ন্ত্রণ করুন। সংরক্ষণ করলে পাবলিক পেজে এই কনটেন্ট প্রকাশ হবে।</p><form id="donationPageBuilderForm"><div class="formgrid"><div><label for="donationIntro">হিরো পরিচিতি</label><textarea id="donationIntro" rows="3"></textarea></div><div><label for="donationNotice">লেনদেনের নিরাপত্তা সতর্কবার্তা</label><textarea id="donationNotice" rows="3"></textarea></div></div><div id="donationPageBuilderFields"></div><fieldset class="donation-section-switches"><legend>কোন কোন সেকশন ওয়েবসাইটে দেখাবেন</legend><div id="donationSectionSwitches"></div></fieldset><div class="actions"><button type="submit" id="donationPageSave">সম্পূর্ণ পেজ সংরক্ষণ ও প্রকাশ</button><button type="button" class="secondary" id="donationPageReload">সর্বশেষ সংরক্ষিত তথ্য পুনরায় আনুন</button></div><p id="donationSettingsStatus" class="muted" aria-live="polite"></p></form></section><section class="panel donation-submissions" id="donationSubmissions"><h3>দাতাদের জমা দেওয়া লেনদেন</h3><p class="muted">প্রতিটি লেনদেন যাচাই করে অনুমোদন বা বাতিল করুন। অনুমোদন না হওয়া পর্যন্ত কোনো জমা যাচাইকৃত হিসেবে গণ্য হবে না।</p><p id="donationSubmissionError" class="error" hidden></p><div class="tablewrap"><table><thead><tr><th>দাতা</th><th>খাত</th><th>পরিমাণ</th><th>মাধ্যম / ট্রানজেকশন</th><th>অবস্থা</th><th>পর্যালোচনা</th></tr></thead><tbody id="donationSubmissionRows"></tbody></table></div></section><div id="donationCategories" class="donation-admin-categories"></div><section class="panel" id="donationEditorPanel" hidden><h3 id="donationFormTitle">নতুন পেমেন্ট তথ্য</h3><p id="donationFormHint" class="muted"></p><form id="donationPaymentForm"><div class="formgrid" id="donationProviderFields"><div><label for="donationProvider" id="donationProviderLabel">ব্যাংকের নাম *</label><select id="donationProvider" required><option value="">ব্যাংক নির্বাচন করুন</option></select></div><div><label for="donationHolder">হিসাবধারীর নাম</label><input id="donationHolder" placeholder="হিসাবের মালিকের নাম"></div><div><label for="donationRole">হিসাবধারীর পরিচয়/পদবি</label><input id="donationRole" placeholder="যেমন: মসজিদ কমিটি"></div></div><div id="donationPhoneFields"><label for="donationPhone">মোবাইল নম্বর *</label><input id="donationPhone" inputmode="tel" placeholder="মোবাইল নম্বর"></div><div id="donationBankFields" class="formgrid"><div><label for="donationAccount">ব্যাংক হিসাব নম্বর *</label><input id="donationAccount" placeholder="ব্যাংক অ্যাকাউন্ট নম্বর"></div><div><label for="donationBranch">ব্যাংক শাখা *</label><select id="donationBranch"><option value="">প্রথমে ব্যাংক নির্বাচন করুন</option></select><small class="muted" id="donationBranchHelp">নির্বাচিত ব্যাংকের শাখা এখানে দেখা যাবে।</small></div><div><label for="donationKind">অ্যাকাউন্টের ধরন *</label><select id="donationKind"><option value="">অ্যাকাউন্টের ধরন নির্বাচন করুন</option></select></div></div><div id="donationQrFields"><label for="donationQr">QR কোডের ছবি (সর্বোচ্চ ৮ MB) *</label><input id="donationQr" type="file" accept="image/jpeg,image/png,image/webp"><small class="muted" id="donationQrCurrent"></small></div><label for="donationDetails">অনুদান পাঠানোর নির্দেশনা/অতিরিক্ত তথ্য</label><textarea id="donationDetails" rows="3"></textarea><div class="formgrid"><div><label for="donationSort">প্রদর্শনের ক্রম</label><input id="donationSort" type="number" min="-9999" max="9999" value="0"></div><div><label><input id="donationActive" type="checkbox" checked style="width:auto"> সক্রিয় রাখুন</label><label><input id="donationPublic" type="checkbox" style="width:auto"> ওয়েবসাইটে প্রকাশ করুন</label></div></div><div class="actions"><button type="submit" id="donationSave">সংরক্ষণ</button><button type="button" id="donationCancel" class="secondary">বাতিল</button></div></form></section>';
 const showError=error=>{const el=$('donationAdminError');if(el){el.hidden=false;el.textContent=error?.message||String(error)}};
 const setStatus=(id,value)=>{const el=$(id);if(el)el.textContent=value};
 const recordText=(items,keys)=> (items||[]).map(item=>keys.map(k=>String(item?.[k]??'').replace(/\\|/g,'／').replace(/\\n/g,' ')).join(' | ')).join('\n');
 function renderPageBuilder(){
  const fieldHtml=pageFields.map(([key,label,type])=>{const value=content[key]??defaultContent[key]??'';let input='';
   if(type==='textarea')input='<textarea id="page_'+key+'" rows="3">'+escape(value)+'</textarea>';
   else if(type==='lines')input='<textarea id="page_'+key+'" rows="4">'+escape((value||[]).join('\n'))+'</textarea>';
   else if(type==='records4')input='<textarea id="page_'+key+'" rows="7">'+escape(recordText(value,['icon','title','description','button_label']))+'</textarea><small class="muted">প্রতি লাইনে চারটি অংশ | দিয়ে আলাদা করুন।</small>';
   else if(type==='records3')input='<textarea id="page_'+key+'" rows="6">'+escape(recordText(value,['icon','title','description']))+'</textarea><small class="muted">প্রতি লাইনে তিনটি অংশ | দিয়ে আলাদা করুন।</small>';
   else if(type==='records2')input='<textarea id="page_'+key+'" rows="6">'+escape(recordText(value,['question','answer']))+'</textarea><small class="muted">প্রতি লাইনে প্রশ্ন ও উত্তর | দিয়ে আলাদা করুন।</small>';
   else if(type==='numbers')input='<input id="page_'+key+'" value="'+escape((value||[]).join(', '))+'" placeholder="100, 500, 1000">';
   else input='<input id="page_'+key+'" type="'+(type==='color'?'color':'text')+'" value="'+escape(value)+'" '+(type==='color'?'class="donation-color-input"':'')+'>';
   return '<div class="donation-builder-field donation-builder-'+type+'"><label for="page_'+key+'">'+label+'</label>'+input+'</div>';
  }).join('');
  $('donationPageBuilderFields').innerHTML='<div class="donation-builder-grid">'+fieldHtml+'</div>';
  $('donationSectionSwitches').innerHTML=Object.entries(sectionLabels).map(([key,label])=>'<label class="donation-switch"><input type="checkbox" id="section_'+key+'" '+(content.sections?.[key]!==false?'checked':'')+'> '+label+'</label>').join('');
  $('donationIntro').value=settings.intro_text||defaultIntro;$('donationNotice').value=settings.notice_text||defaultNotice;
 }
 function parseRecords(value,count){return String(value||'').split('\n').map(line=>line.trim()).filter(Boolean).map(line=>{const p=line.split('|').map(x=>x.trim());if(p.length<count)throw new Error('কার্ড/প্রশ্নের প্রতিটি লাইনে '+count+'টি অংশ | দিয়ে আলাদা করুন।');return p})}
 function collectPageContent(){
  const next={...defaultContent,...content,sections:{...defaultContent.sections,...(content.sections||{})}};
  for(const [key,,type] of pageFields){const el=$('page_'+key);if(!el)continue;const value=el.value;
   if(type==='lines')next[key]=value.split('\n').map(x=>x.trim()).filter(Boolean);
   else if(type==='numbers'){const nums=value.split(',').map(x=>Number(x.trim())).filter(x=>Number.isSafeInteger(x)&&x>0&&x<=10000000);if(!nums.length)throw new Error('অনুদানের অন্তত একটি সঠিক নির্ধারিত অঙ্ক দিন।');next[key]=[...new Set(nums)]}
   else if(type==='records4')next[key]=parseRecords(value,4).map(([icon,title,description,button_label])=>({icon,title,description,button_label})).filter(x=>x.title);
   else if(type==='records3')next[key]=parseRecords(value,3).map(([icon,title,description])=>({icon,title,description})).filter(x=>x.title);
   else if(type==='records2')next[key]=parseRecords(value,2).map(([question,answer])=>({question,answer})).filter(x=>x.question);
   else next[key]=value.trim();
  }
  for(const key of ['theme_primary','theme_accent','theme_background'])if(!/^#[0-9a-f]{6}$/i.test(next[key]))throw new Error('রঙের মান অবশ্যই বৈধ HEX রং হতে হবে।');
  if(next.hero_image_url){let imageUrl;try{imageUrl=new URL(next.hero_image_url)}catch{}if(!imageUrl||imageUrl.protocol!=='https:')throw new Error('হিরো ছবির URL অবশ্যই HTTPS হতে হবে।')}
  const allowed=['verse','giving','payment','submission','notice','report','transparency','thanks'];
  next.section_order=(next.section_order||[]).filter(x=>allowed.includes(x));delete next.faq_title;delete next.faq_items;delete next.sections.faq;delete next.purpose_title;delete next.purpose_intro;delete next.purpose_cards;next.sections.purpose=false;next.section_order=(next.section_order||[]).filter(x=>x!=='purpose');
  for(const key of Object.keys(sectionLabels))next.sections[key]=$('section_'+key).checked;
  return next;
 }
 function renderSubmissions(){
  const body=$('donationSubmissionRows');if(!body)return;
  const labels={pending:'যাচাই অপেক্ষমাণ',verified:'অনুমোদিত',rejected:'বাতিল'};
  const methodNames={bkash:'বিকাশ',nagad:'নগদ',rocket:'রকেট',bank:'ব্যাংক',qr:'বাংলা QR'};
  body.innerHTML=submissions.length?submissions.map(row=>'<tr><td>'+escape(row.donor_name)+'<br><small>'+escape(row.donor_phone||'')+'</small></td><td>'+escape(row.fund_category)+'</td><td>৳ '+Number(row.amount).toLocaleString('bn-BD')+'</td><td>'+escape(methodNames[row.payment_method]||row.payment_method)+'<br><strong>'+escape(row.transaction_id)+'</strong></td><td>'+labels[row.status]+'</td><td>'+(row.status==='pending'?'<button type="button" data-review="verified" data-id="'+row.id+'">অনুমোদন</button> <button type="button" class="secondary" data-review="rejected" data-id="'+row.id+'">বাতিল</button>':'<small>'+escape(row.admin_note||'পর্যালোচনা সম্পন্ন')+'</small>')+'</td></tr>').join(''):'<tr><td colspan="6">এখনো কোনো অনুদান জমা পড়েনি।</td></tr>';
 }

 const method=type=>methods.find(x=>x.type===type);
 function renderCategories(){
  $('donationCategories').innerHTML=methods.map(m=>{const list=rows.filter(r=>r.method_type===m.type);return '<section class="panel donation-admin-category"><div class="actions" style="justify-content:space-between;align-items:center"><div style="display:flex;align-items:center;gap:10px">'+(paymentLogos[m.type]?'<img src="'+paymentLogos[m.type]+'" alt="'+m.label+' লোগো" loading="lazy" referrerpolicy="no-referrer" style="width:36px;height:36px;object-fit:contain;border-radius:9px;background:#fff;padding:3px;border:1px solid #e6dcc5">':'<span aria-hidden="true" style="display:grid;place-items:center;width:36px;height:36px;border-radius:9px;background:#f4ecd5;color:#174b34;font-weight:800">'+(m.bank?'🏦':m.qr?'▦':'☪')+'</span>')+'<div><h3>'+m.label+'</h3><p class="muted">'+m.desc+'</p></div></div><button type="button" data-add-type="'+m.type+'">+ '+m.label+' যোগ করুন</button></div><div class="donation-admin-list">'+(list.length?list.map(row=>'<article class="detailcard donation-admin-entry"><div class="actions" style="justify-content:space-between"><strong>'+escape(row.provider_name||m.label)+'</strong><span>'+(row.is_active?'সক্রিয়':'নিষ্ক্রিয়')+' · '+(row.is_public?'প্রকাশিত':'খসড়া')+'</span></div>'+(row.holder_name?'<p>হিসাবধারী: '+escape(row.holder_name)+'</p>':'')+(row.phone_number?'<p>মোবাইল: '+escape(row.phone_number)+'</p>':'')+(row.account_number?'<p>হিসাব নম্বর: '+escape(row.account_number)+'</p>':'')+(row.bank_branch?'<p>শাখা: '+escape(row.bank_branch)+'</p>':'')+(row.qr_image_url?'<p>QR কোডের ছবি সংযুক্ত</p>':'')+'<div class="actions"><button type="button" data-edit="'+row.id+'">সম্পাদনা</button><button type="button" data-publish="'+row.id+'">'+(row.is_public?'অপ্রকাশিত করুন':'প্রকাশ করুন')+'</button><button type="button" data-active="'+row.id+'">'+(row.is_active?'বন্ধ করুন':'সক্রিয় করুন')+'</button><button type="button" data-delete="'+row.id+'" class="secondary">মুছুন</button></div></article>').join(''):'<p class="muted">এখনো কোনো তথ্য যোগ করা হয়নি।</p>')+'</div></section>'}).join('');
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
  const [{data:paymentData,error:paymentError},{data:settingsData,error:settingsError}]=await Promise.all([supabase.from('site_donation_payment_options').select('*').order('sort_order',{ascending:true}).order('created_at',{ascending:false}),supabase.from('site_donation_settings').select('intro_text,notice_text,content_config').eq('id','default').maybeSingle()]);
  if(paymentError)throw paymentError;if(settingsError)throw settingsError;rows=paymentData||[];settings={...settings,...settingsData};content={...defaultContent,...(settings.content_config||{})};content.sections={...defaultContent.sections,...(content.sections||{})};renderPageBuilder();renderCategories();
  const result=await supabase.from('donation_submissions').select('*').order('created_at',{ascending:false}).limit(100);
  if(result.error){const el=$('donationSubmissionError');el.hidden=false;el.textContent='লেনদেন পর্যালোচনা লোড হয়নি। প্রয়োজনীয় ডেটাবেস মাইগ্রেশন চালু আছে কি না পরীক্ষা করুন। '+result.error.message;submissions=[]}
  else{submissions=result.data||[];$('donationSubmissionError').hidden=true}
  renderSubmissions();
 }
 $('donationPageBuilderForm').onsubmit=async e=>{e.preventDefault();const button=$('donationPageSave');button.disabled=true;try{const next=collectPageContent();const payload={id:'default',intro_text:$('donationIntro').value.trim(),notice_text:$('donationNotice').value.trim(),content_config:next,updated_by:user.id,updated_at:new Date().toISOString()};const{error}=await supabase.from('site_donation_settings').upsert(payload,{onConflict:'id'});if(error)throw error;content=next;settings={...settings,...payload};setStatus('donationSettingsStatus','নতুন দান পেজের সব পরিবর্তন সংরক্ষিত হয়েছে। পাবলিক পেজ রিফ্রেশ করলে আপডেট দেখাবে।')}catch(error){showError(error);setStatus('donationSettingsStatus',error.message||String(error))}finally{button.disabled=false}};
 $('donationPageReload').onclick=()=>load().catch(showError);
 $('donationSubmissions').onclick=async e=>{const b=e.target.closest('button[data-review]');if(!b)return;const id=b.dataset.id,status=b.dataset.review;if(!confirm(status==='verified'?'এই অনুদানটি যাচাই করে অনুমোদন করবেন?':'এই অনুদানটি বাতিল করবেন?'))return;const note=prompt('পর্যালোচনার নোট (ঐচ্ছিক):','');if(note===null)return;b.disabled=true;try{const{error}=await supabase.from('donation_submissions').update({status,admin_note:note.trim()||null,reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq('id',id);if(error)throw error;await load()}catch(error){showError(error)}finally{b.disabled=false}};
 $('donationCategories').onclick=e=>{const b=e.target.closest('button[data-add-type]');if(b)openEditor(b.dataset.addType)};
 $('donationPaymentForm').onsubmit=async e=>{
  e.preventDefault();const save=$('donationSave');save.disabled=true;let uploadedPath=null;
  try{
   const m=method(activeType);if(!m)throw new Error('পেমেন্টের বিভাগ নির্বাচন করুন।');
   const provider=m.qr?'বাংলা QR':(m.bank?$('donationProvider').value.trim():m.provider),phone=$('donationPhone').value.trim(),account=$('donationAccount').value.trim();
   if(m.bank&&!provider)throw new Error('ব্যাংকের নাম নির্বাচন করুন।');if(m.bank&&!$('donationBranch').value)throw new Error('ব্যাংক শাখা নির্বাচন করুন।');if(m.bank&&!$('donationKind').value)throw new Error('অ্যাকাউন্টের ধরন নির্বাচন করুন।');if(m.phone&&!phone)throw new Error(m.label+' নম্বর লিখুন।');if(activeType==='bkash'||activeType==='nagad'){const digits=phone.replace(/\D/g,'');if(!/^01[3-9]\d{8}$/.test(digits))throw new Error(m.label+' নম্বর অবশ্যই সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর হতে হবে।')}if(activeType==='rocket'&&![11,12].includes(phone.replace(/\D/g,'').length))throw new Error('রকেট নম্বর ১১ অথবা ১২ সংখ্যার হতে হবে।');if(m.bank&&!account)throw new Error('ব্যাংক হিসাব নম্বর লিখুন।');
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
