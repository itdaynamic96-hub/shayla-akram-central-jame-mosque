-- Admin-editable donation page builder and private donor submission review.
alter table public.site_donation_settings
  add column if not exists content_config jsonb not null default '{}'::jsonb;

update public.site_donation_settings
set content_config = jsonb_build_object(
  'hero_kicker','আপনার সহযোগিতা · আমাদের সম্মিলিত অঙ্গীকার',
  'hero_title','আপনার অনুদানে সমৃদ্ধ হোক আমাদের মসজিদ',
  'hero_button','এখনই অনুদান দিন ↓',
  'hero_chips',jsonb_build_array('মসজিদের উন্নয়ন','বিদ্যুৎ ও আলোকসজ্জা','পানি ও পরিচ্ছন্নতা','সুযোগ-সুবিধা','সাধারণ অনুদান'),
  'purpose_title','আপনার অনুদানের সম্ভাব্য খাত',
  'purpose_intro','মসজিদের প্রয়োজন, রক্ষণাবেক্ষণ ও মুসল্লিদের সুবিধা বিবেচনায় নিচের খাতগুলোতে সহযোগিতা করতে পারেন। নির্দিষ্ট প্রকল্প ও ব্যয়ের তথ্য কর্তৃপক্ষের অনুমোদনের ভিত্তিতে প্রকাশ করা হবে।',
  'purpose_cards',jsonb_build_array(
    jsonb_build_object('icon','☪','title','মসজিদের উন্নয়ন','description','মসজিদের অবকাঠামো, সংস্কার, রক্ষণাবেক্ষণ ও সার্বিক উন্নয়ন কাজে সহযোগিতা।','button_label','এই খাতে দান করুন'),
    jsonb_build_object('icon','✧','title','বিদ্যুৎ ও আলোকসজ্জা','description','বিদ্যুৎ বিল, ফ্যান, লাইট ও প্রয়োজনীয় আলোকসজ্জার ব্যবস্থায় সহায়তা।','button_label','এই খাতে দান করুন'),
    jsonb_build_object('icon','💧','title','পানি ও পরিচ্ছন্নতা','description','পানির ব্যবস্থা, অজুখানা, টয়লেট ও মসজিদ প্রাঙ্গণের পরিচ্ছন্নতা বজায় রাখতে সহযোগিতা।','button_label','এই খাতে দান করুন'),
    jsonb_build_object('icon','⌂','title','মসজিদের সুযোগ-সুবিধা','description','মুসল্লিদের প্রয়োজনীয় সরঞ্জাম ও আরামদায়ক ইবাদতের পরিবেশ উন্নয়নে সহায়তা।','button_label','এই খাতে দান করুন'),
    jsonb_build_object('icon','♡','title','সাধারণ অনুদান','description','মসজিদের জরুরি ও অনুমোদিত প্রয়োজন অনুযায়ী কর্তৃপক্ষের বিবেচনায় ব্যবহারযোগ্য অনুদান।','button_label','এই খাতে দান করুন')
  ),
  'verse_kicker','পবিত্র কুরআনের অনুপ্রেরণা',
  'verse_arabic','مَثَلُ الَّذِينَ يُنْفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ',
  'verse_text','যারা আল্লাহর পথে নিজেদের সম্পদ ব্যয় করে, তাদের উপমা একটি শস্যবীজের মতো, যা সাতটি শীষ উৎপন্ন করে; প্রতিটি শীষে থাকে একশত দানা।',
  'verse_source','সূরা আল-বাকারা · আয়াত ২৬১ (অর্থের ভাবানুবাদ)',
  'amount_kicker','আপনার সামর্থ্য অনুযায়ী',
  'amount_title','অনুদানের পরিমাণ বেছে নিন',
  'amount_description','একটি নির্ধারিত পরিমাণ নির্বাচন করুন অথবা নিজের পরিমাণ লিখুন। এটি শুধু পরিমাণ মনে রাখবে—কোনো স্বয়ংক্রিয় টাকা কাটা বা অনলাইন পেমেন্ট হবে না।',
  'amount_presets',jsonb_build_array(100,500,1000,2000,5000,10000),
  'amount_custom_label','অথবা নিজের পরিমাণ লিখুন (টাকা)',
  'amount_custom_placeholder','যেমন: ৭৫০',
  'amount_copy_label','নির্বাচিত পরিমাণ কপি করুন',
  'impact_kicker','আপনার আন্তরিকতাই বড়',
  'impact_title','আপনার সহযোগিতায় এগিয়ে যাবে কল্যাণের কাজ',
  'impact_description','দান শুধু অর্থের পরিমাণ নয়—এটি মানুষের পাশে দাঁড়ানোর সদিচ্ছা। আপনার সামর্থ্য অনুযায়ী সহযোগিতা মসজিদের প্রয়োজনীয় কাজে সহায়ক হতে পারে।',
  'impact_items',jsonb_build_array(
    jsonb_build_object('icon','✦','title','সামর্থ্য অনুযায়ী দান','description','ছোট বা বড়—প্রতিটি আন্তরিক সহযোগিতাই মূল্যবান।'),
    jsonb_build_object('icon','✓','title','দায়িত্বশীল ব্যবহার','description','অনুদান অনুমোদিত প্রয়োজন ও কর্তৃপক্ষের তত্ত্বাবধানে ব্যবহারের জন্য।'),
    jsonb_build_object('icon','♡','title','সম্মিলিত কল্যাণ','description','মুসল্লিদের জন্য সুন্দর ও পরিচ্ছন্ন পরিবেশ গড়ে তুলতে পাশে থাকুন।')
  ),
  'impact_button','পরবর্তী ধাপ দেখুন →',
  'payment_kicker','সহজ · নিরাপদ · যাচাইকৃত',
  'payment_title','আপনার পছন্দের মাধ্যমে অনুদান পাঠান',
  'payment_description','নিচে প্রকাশিত পেমেন্ট তথ্য থেকে পছন্দের মাধ্যম নির্বাচন করুন। টাকা পাঠানোর আগে প্রাপকের নাম ও নম্বর মিলিয়ে নিন।',
  'method_chooser_kicker','সহজ · পরিচিত · সুবিধাজনক',
  'method_chooser_title','আপনার পছন্দের পেমেন্ট মাধ্যম',
  'method_chooser_description','নিচে প্রকাশিত সক্রিয় মাধ্যমগুলো থেকে নির্বাচন করুন। শুধু কর্তৃপক্ষের যুক্ত করা যাচাইকৃত তথ্যই দেখানো হবে।',
  'notice_title','লেনদেনের আগে নিরাপত্তা নিশ্চিত করুন',
  'report_kicker','আস্থা ও জবাবদিহি',
  'report_title','স্বচ্ছতাই আমাদের অঙ্গীকার',
  'report_description','প্রকৃত আয়-ব্যয়, অনুদানের হিসাব ও প্রকল্পের অগ্রগতি যাচাই এবং কর্তৃপক্ষের অনুমোদনের পর প্রকাশ করা হবে।',
  'report_items',jsonb_build_array(
    jsonb_build_object('icon','✓','title','যাচাইকৃত তথ্য','description','অনুমোদিত হিসাব প্রকাশ'),
    jsonb_build_object('icon','▤','title','প্রকল্পভিত্তিক বিবরণ','description','কাজের অগ্রগতি ও ব্যয়ের তথ্য'),
    jsonb_build_object('icon','♡','title','গোপনীয়তার সম্মান','description','অনুমতি ছাড়া দাতার নাম প্রকাশ নয়')
  ),
  'faq_title','সাধারণ জিজ্ঞাসা',
  'faq_items',jsonb_build_array(
    jsonb_build_object('question','এই পেজে কি সরাসরি টাকা পাঠানো যাবে?','answer','না। এখানে প্রকাশিত নম্বর, ব্যাংক হিসাব বা QR ব্যবহার করে সংশ্লিষ্ট ব্যাংক/মোবাইল অ্যাপ থেকে নিজে লেনদেন করতে হবে। এই ওয়েবপেজ নিজে কোনো টাকা কাটে না।'),
    jsonb_build_object('question','অনুদানের সঠিক তথ্য কীভাবে নিশ্চিত হব?','answer','টাকা পাঠানোর আগে প্রাপকের নাম, নম্বর, হিসাব নম্বর ও অ্যাকাউন্টের ধরন মিলিয়ে নিন। সন্দেহ হলে মসজিদ কর্তৃপক্ষের সঙ্গে যোগাযোগ করুন।'),
    jsonb_build_object('question','অনুদানের হিসাব কোথায় প্রকাশ হবে?','answer','যাচাই ও কর্তৃপক্ষের অনুমোদনের পর প্রকৃত আয়-ব্যয় এবং প্রকল্পের অগ্রগতির তথ্য এখানে প্রকাশ করা হবে।')
  ),
  'thanks_icon','✦',
  'thanks_title','প্রতিটি সহযোগিতার জন্য আন্তরিক কৃতজ্ঞতা',
  'thanks_body','আপনার দান ছোট বা বড়—প্রতিটি আন্তরিক সহযোগিতাই মূল্যবান। আল্লাহ তাআলা সকল দাতার দান কবুল করুন এবং উত্তম প্রতিদান দান করুন। আমিন।',
  'floating_cta','দান করুন ↓',
  'submission_title','অনুদানের তথ্য জমা দিন',
  'submission_description','পেমেন্ট সম্পন্ন করার পর টাকার পরিমাণ, অনুদানের খাত ও ট্রানজেকশন আইডি জমা দিন। কর্তৃপক্ষ যাচাই করে অনুমোদন বা বাতিল করবেন।',
  'submission_button','যাচাইয়ের জন্য জমা দিন',
  'hero_image_url','',
  'theme_primary','#0b3527',
  'theme_accent','#d9b45d',
  'theme_background','#f5f2e8',
  'section_order',jsonb_build_array('purpose','verse','giving','payment','submission','notice','report','faq','thanks'),
  'sections',jsonb_build_object('purpose',true,'verse',true,'giving',true,'payment',true,'submission',true,'notice',true,'report',true,'faq',true,'thanks',true,'floating_cta',true)
)
where id='default' and (content_config is null or content_config='{}'::jsonb);

create table if not exists public.donation_submissions (
  id uuid primary key default gen_random_uuid(),
  donor_name text not null check (length(trim(donor_name)) between 2 and 120),
  donor_phone text,
  fund_category text not null check (length(trim(fund_category)) between 1 and 120),
  amount numeric(12,2) not null check (amount > 0 and amount <= 10000000),
  payment_method text not null check (payment_method in ('bkash','nagad','rocket','bank','qr')),
  transaction_id text not null check (length(trim(transaction_id)) between 4 and 120),
  note text,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  admin_note text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists donation_submissions_payment_tx_unique
  on public.donation_submissions(payment_method,lower(trim(transaction_id)));
create index if not exists donation_submissions_status_created_idx
  on public.donation_submissions(status,created_at desc);

alter table public.donation_submissions enable row level security;
drop policy if exists donation_submissions_public_insert on public.donation_submissions;
create policy donation_submissions_public_insert on public.donation_submissions
  for insert to anon,authenticated with check (
    status='pending'
    and length(trim(donor_name)) between 2 and 120
    and length(trim(fund_category)) between 1 and 120
    and amount > 0 and amount <= 10000000
    and payment_method in ('bkash','nagad','rocket','bank','qr')
    and length(trim(transaction_id)) between 4 and 120
    and length(coalesce(donor_phone,'')) <= 32
    and length(coalesce(note,'')) <= 1000
    and admin_note is null and reviewed_by is null and reviewed_at is null
  );
drop policy if exists donation_submissions_admin_read on public.donation_submissions;
create policy donation_submissions_admin_read on public.donation_submissions
  for select to authenticated using (
    public.has_access(array['super_admin','admin','website_admin'],null)
    or public.module_record_access('m88','mosque',false)
  );
drop policy if exists donation_submissions_admin_update on public.donation_submissions;
create policy donation_submissions_admin_update on public.donation_submissions
  for update to authenticated
  using (
    public.has_access(array['super_admin','admin','website_admin'],null)
    or public.module_record_access('m88','mosque',true)
  )
  with check (
    (public.has_access(array['super_admin','admin','website_admin'],null)
      or public.module_record_access('m88','mosque',true))
    and status in ('pending','verified','rejected')
    and (reviewed_by is null or reviewed_by=(select auth.uid()))
  );
grant insert on public.donation_submissions to anon,authenticated;
grant select,update on public.donation_submissions to authenticated;

create or replace function public.guard_donation_submission_review()
returns trigger language plpgsql set search_path=public as $$
begin
  if new.donor_name is distinct from old.donor_name
     or new.donor_phone is distinct from old.donor_phone
     or new.fund_category is distinct from old.fund_category
     or new.amount is distinct from old.amount
     or new.payment_method is distinct from old.payment_method
     or new.transaction_id is distinct from old.transaction_id
     or new.note is distinct from old.note
     or new.created_at is distinct from old.created_at then
    raise exception 'Donation submission details are immutable after submission.';
  end if;
  if new.status is distinct from old.status then
    if new.status not in ('verified','rejected') then
      raise exception 'Review status must be verified or rejected.';
    end if;
    new.reviewed_at=coalesce(new.reviewed_at,now());
  end if;
  return new;
end $$;
drop trigger if exists donation_submission_review_guard on public.donation_submissions;
create trigger donation_submission_review_guard
before update on public.donation_submissions
for each row execute function public.guard_donation_submission_review();
