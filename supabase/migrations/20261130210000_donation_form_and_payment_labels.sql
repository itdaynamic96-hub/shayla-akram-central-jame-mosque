-- Seed the complete editable donor form and payment detail labels.
update public.site_donation_settings
set content_config=content_config || jsonb_build_object(
 'submission_kicker','লেনদেনের তথ্য যাচাই',
 'submission_donor_label','দাতার নাম',
 'submission_phone_label','মোবাইল নম্বর (ঐচ্ছিক)',
 'submission_amount_label','অনুদানের পরিমাণ (টাকা)',
 'submission_fund_label','অনুদানের খাত',
 'submission_method_label','যে মাধ্যমে টাকা পাঠিয়েছেন',
 'submission_transaction_label','ট্রানজেকশন আইডি',
 'submission_note_label','অতিরিক্ত তথ্য (ঐচ্ছিক)',
 'faq_kicker','আপনার জানার জন্য',
 'payment_holder_label','অ্যাকাউন্ট হোল্ডার',
 'payment_phone_label','মোবাইল নম্বর',
 'payment_account_label','একাউন্ট নম্বর',
 'payment_branch_label','ব্রাঞ্চ',
 'payment_account_kind_label','একাউন্টের ধরন',
 'payment_recipient_label','প্রাপক',
 'payment_instruction_label','নির্দেশনা',
 'payment_details_label','বিবরণ'
),
updated_at=now()
where id='default';

update public.site_donation_settings
set content_config=jsonb_set(content_config,'{section_order}',
 '["purpose","verse","giving","payment","submission","notice","report","transparency","faq","thanks"]'::jsonb),
updated_at=now()
where id='default';
