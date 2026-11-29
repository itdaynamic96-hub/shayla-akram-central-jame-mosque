-- Expand website donation categories and allow multiple published QR codes.
alter table public.site_donation_payment_options
  drop constraint if exists site_donation_payment_options_method_type_check;
alter table public.site_donation_payment_options
  add constraint site_donation_payment_options_method_type_check
  check (method_type in ('bkash','rocket','nagad','bank','qr'));
alter table public.site_donation_payment_options
  drop constraint if exists site_donation_payment_contact_check;
alter table public.site_donation_payment_options
  add constraint site_donation_payment_contact_check check (
    (method_type in ('bkash','rocket','nagad') and coalesce(phone_number,'') <> '')
    or (method_type='bank' and coalesce(account_number,'') <> '')
    or (method_type='qr' and coalesce(qr_image_url,'') like 'https://%')
  );
drop index if exists public.site_donation_single_public_qr_idx;
