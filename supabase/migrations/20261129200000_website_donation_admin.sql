-- Website-owned donation information, completely separate from Accounts payment methods.
create table if not exists public.site_donation_payment_options (
  id uuid primary key default gen_random_uuid(),
  method_type text not null check (method_type in ('bkash','nagad','bank','qr')),
  provider_name text not null check (length(trim(provider_name)) > 0),
  holder_name text,
  holder_role text,
  phone_number text,
  account_number text,
  bank_branch text,
  account_kind text,
  other_details text,
  qr_image_url text,
  qr_storage_path text,
  sort_order integer not null default 0 check (sort_order between -9999 and 9999),
  is_active boolean not null default true,
  is_public boolean not null default false,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint site_donation_payment_contact_check check (
    (method_type in ('bkash','nagad') and coalesce(phone_number,'') <> '')
    or (method_type='bank' and coalesce(account_number,'') <> '')
    or (method_type='qr' and coalesce(qr_image_url,'') like 'https://%')
  ),
  constraint site_donation_payment_qr_https_check check (qr_image_url is null or qr_image_url like 'https://%')
);
create index if not exists site_donation_payment_public_order_idx
  on public.site_donation_payment_options (method_type,is_public,is_active,sort_order,created_at desc);
create unique index if not exists site_donation_single_public_qr_idx
  on public.site_donation_payment_options ((method_type))
  where method_type='qr' and is_active=true and is_public=true;

alter table public.site_donation_payment_options enable row level security;
drop policy if exists site_donation_public_read on public.site_donation_payment_options;
create policy site_donation_public_read on public.site_donation_payment_options
  for select to anon,authenticated using (is_active=true and is_public=true);
drop policy if exists site_donation_admin_read on public.site_donation_payment_options;
create policy site_donation_admin_read on public.site_donation_payment_options
  for select to authenticated using (
    public.has_access(array['super_admin','admin','website_admin'],null)
    or public.module_record_access('m88','mosque',false)
  );
drop policy if exists site_donation_admin_insert on public.site_donation_payment_options;
create policy site_donation_admin_insert on public.site_donation_payment_options
  for insert to authenticated with check (
    (public.has_access(array['super_admin','admin','website_admin'],null)
      or public.module_record_access('m88','mosque',true))
    and (created_by is null or created_by=(select auth.uid()))
    and (updated_by is null or updated_by=(select auth.uid()))
  );
drop policy if exists site_donation_admin_update on public.site_donation_payment_options;
create policy site_donation_admin_update on public.site_donation_payment_options
  for update to authenticated
  using (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true))
  with check (
    (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true))
    and (updated_by is null or updated_by=(select auth.uid()))
  );
drop policy if exists site_donation_admin_delete on public.site_donation_payment_options;
create policy site_donation_admin_delete on public.site_donation_payment_options
  for delete to authenticated using (
    public.has_access(array['super_admin','admin','website_admin'],null)
    or public.module_record_access('m88','mosque',true)
  );
grant select on public.site_donation_payment_options to anon,authenticated;
grant insert,update,delete on public.site_donation_payment_options to authenticated;

create table if not exists public.site_donation_settings (
  id text primary key default 'default' check (id='default'),
  intro_text text not null default 'মসজিদের কার্যক্রম ও উন্নয়নে আপনার অনুদান স্বাগত। নিচে প্রকাশিত অনুমোদিত পেমেন্ট তথ্য ব্যবহার করে অনুদান পাঠাতে পারবেন।',
  notice_text text not null default 'লেনদেন সম্পন্ন করার আগে প্রাপকের নাম ও নম্বর মিলিয়ে নিন। টাকা পাঠানোর পর ট্রানজেকশন আইডি সংরক্ষণ করুন।',
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.site_donation_settings enable row level security;
drop policy if exists site_donation_settings_public_read on public.site_donation_settings;
create policy site_donation_settings_public_read on public.site_donation_settings
  for select to anon,authenticated using (true);
drop policy if exists site_donation_settings_admin_insert on public.site_donation_settings;
create policy site_donation_settings_admin_insert on public.site_donation_settings
  for insert to authenticated with check (
    (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true))
    and (updated_by is null or updated_by=(select auth.uid()))
  );
drop policy if exists site_donation_settings_admin_update on public.site_donation_settings;
create policy site_donation_settings_admin_update on public.site_donation_settings
  for update to authenticated
  using (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true))
  with check (
    (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true))
    and (updated_by is null or updated_by=(select auth.uid()))
  );
grant select on public.site_donation_settings to anon,authenticated;
grant insert,update on public.site_donation_settings to authenticated;
insert into public.site_donation_settings(id) values ('default') on conflict (id) do nothing;

-- QR uploads are stored in the public site-media bucket, under a website-only path.
drop policy if exists site_donation_qr_upload on storage.objects;
create policy site_donation_qr_upload on storage.objects
  for insert to authenticated with check (
    bucket_id='site-media' and name like 'donation-qr/%'
    and owner_id=(select auth.uid())::text
    and (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true))
  );
drop policy if exists site_donation_qr_update on storage.objects;
create policy site_donation_qr_update on storage.objects
  for update to authenticated
  using (bucket_id='site-media' and name like 'donation-qr/%'
    and (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true)))
  with check (bucket_id='site-media' and name like 'donation-qr/%'
    and (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true)));
drop policy if exists site_donation_qr_delete on storage.objects;
create policy site_donation_qr_delete on storage.objects
  for delete to authenticated using (
    bucket_id='site-media' and name like 'donation-qr/%'
    and (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true))
  );
