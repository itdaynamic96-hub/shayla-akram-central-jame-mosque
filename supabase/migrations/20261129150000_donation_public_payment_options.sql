-- Public donation display and QR management.
-- Existing payment methods remain private until an administrator explicitly publishes them.
alter table public.account_payment_methods
  add column if not exists qr_image_url text,
  add column if not exists qr_storage_path text,
  add column if not exists sort_order integer not null default 0,
  add column if not exists is_public boolean not null default false;

alter table public.account_payment_methods
  drop constraint if exists account_payment_methods_method_type_check,
  add constraint account_payment_methods_method_type_check
    check (method_type = any (array['bkash','nagad','bank','other','qr']));

alter table public.account_payment_methods
  drop constraint if exists account_payment_methods_contact_check,
  add constraint account_payment_methods_contact_check
    check (
      ((method_type = any (array['bkash','nagad'])) and coalesce(phone_number,'') <> '')
      or (method_type = 'bank' and coalesce(account_number,'') <> '')
      or method_type = 'other'
      or (method_type = 'qr' and coalesce(qr_image_url,'') like 'https://%')
    );

alter table public.account_payment_methods
  drop constraint if exists account_payment_methods_qr_url_https_check,
  add constraint account_payment_methods_qr_url_https_check
    check (qr_image_url is null or qr_image_url like 'https://%');

alter table public.account_payment_methods
  drop constraint if exists account_payment_methods_sort_order_check,
  add constraint account_payment_methods_sort_order_check
    check (sort_order between -9999 and 9999);

create index if not exists account_payment_methods_public_order_idx
  on public.account_payment_methods (institution, method_type, is_public, is_active, sort_order, created_at desc);

create unique index if not exists account_payment_methods_single_public_mosque_qr_idx
  on public.account_payment_methods (institution)
  where institution = 'mosque' and method_type = 'qr' and is_active = true and is_public = true;

drop policy if exists account_payment_methods_public_donation_read on public.account_payment_methods;
create policy account_payment_methods_public_donation_read
  on public.account_payment_methods
  for select to anon
  using (institution = 'mosque' and is_active = true and is_public = true);

grant select (
  id, institution, method_type, provider_name, holder_name, holder_role,
  phone_number, account_number, bank_branch, account_kind, other_details,
  qr_image_url, sort_order, is_active, is_public
) on public.account_payment_methods to anon;

create or replace view public.donation_payment_options
with (security_invoker = true)
as
select
  id, method_type, provider_name, holder_name, holder_role,
  phone_number, account_number, bank_branch, account_kind,
  other_details, qr_image_url, sort_order
from public.account_payment_methods
where institution = 'mosque' and is_active = true and is_public = true;

grant select on public.donation_payment_options to anon, authenticated;

drop policy if exists "donation qr admins upload" on storage.objects;
create policy "donation qr admins upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'site-media'
  and name like 'donation-qr/%'
  and owner_id = (select auth.uid())::text
  and public.accounts_feature_access('mosque', 'm66', true)
);

drop policy if exists "donation qr admins update" on storage.objects;
create policy "donation qr admins update"
on storage.objects for update to authenticated
using (
  bucket_id = 'site-media'
  and name like 'donation-qr/%'
  and public.accounts_feature_access('mosque', 'm66', true)
)
with check (
  bucket_id = 'site-media'
  and name like 'donation-qr/%'
  and public.accounts_feature_access('mosque', 'm66', true)
);

drop policy if exists "donation qr admins delete" on storage.objects;
create policy "donation qr admins delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'site-media'
  and name like 'donation-qr/%'
  and public.accounts_feature_access('mosque', 'm66', true)
);
