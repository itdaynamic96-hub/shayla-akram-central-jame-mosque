-- Add the transparency block and editable payment labels to existing donation page settings.
update public.site_donation_settings
set content_config =
  content_config
  || jsonb_build_object(
    'method_bkash_label','বিকাশ','method_bkash_subtitle','মোবাইল ব্যাংকিং',
    'method_nagad_label','নগদ','method_nagad_subtitle','মোবাইল ব্যাংকিং',
    'method_rocket_label','রকেট','method_rocket_subtitle','মোবাইল ব্যাংকিং',
    'method_bank_label','ব্যাংক','method_bank_subtitle','ব্যাংক ট্রান্সফার',
    'method_qr_label','বাংলা QR','method_qr_subtitle','QR স্ক্যান',
    'bkash_section_title','বিকাশের মাধ্যমে অনুদান',
    'nagad_section_title','নগদের মাধ্যমে অনুদান',
    'rocket_section_title','রকেটের মাধ্যমে অনুদান',
    'bank_section_title','ব্যাংকের মাধ্যমে অনুদান',
    'qr_section_title','বাংলা QR কোডের মাধ্যমে অনুদান',
    'transparency_note','স্বচ্ছতার প্রতিশ্রুতি: যাচাইকৃত আয়-ব্যয় ও প্রকল্পের অগ্রগতির তথ্য কর্তৃপক্ষ অনুমোদন করে প্রকাশ করলে তবেই তা এখানে দেখানো হবে। কোনো অনুমানভিত্তিক সংগ্রহের পরিমাণ বা দাতার ব্যক্তিগত তথ্য প্রকাশ করা হয় না।'
  ),
  updated_at=now()
where id='default';

update public.site_donation_settings
set content_config=jsonb_set(
  jsonb_set(
    content_config,
    '{section_order}',
    coalesce(content_config->'section_order','["purpose","verse","giving","payment","submission","notice","report","faq","thanks"]'::jsonb) - 'thanks'
      || '["transparency","thanks"]'::jsonb
  ),
  '{sections}',
  coalesce(content_config->'sections','{}'::jsonb) || '{"transparency":true}'::jsonb
),
updated_at=now()
where id='default';
