-- Mosque & Foundation management schema for Supabase.
-- Run this entire file in Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'pending' check (role in ('pending','super_admin','admin','accounts_manager','accountant','auditor','website_admin')),
  institution text not null default 'mosque' check (institution in ('mosque','foundation','both')),
  created_at timestamptz not null default now()
);

create or replace function public.has_access(allowed_roles text[], target_institution text default null)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = any(allowed_roles)
      and (target_institution is null or p.institution = 'both' or p.institution = target_institution)
  );
$$;

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.create_profile_for_new_user();

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  institution text not null check (institution in ('mosque','foundation')),
  entry_type text not null check (entry_type in ('income','expense')),
  entry_date date not null default current_date,
  category text not null,
  amount numeric(14,2) not null check (amount > 0),
  payer_or_payee text not null default '',
  payment_method text not null default 'cash' check (payment_method in ('cash','bank','mobile_banking','other')),
  reference_no text not null default '',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_by uuid not null references auth.users(id),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ledger_entries_date_idx on public.ledger_entries(entry_date desc);
create index if not exists ledger_entries_institution_idx on public.ledger_entries(institution, status);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor uuid references auth.users(id),
  table_name text not null,
  record_id text not null,
  action text not null,
  before_data jsonb,
  after_data jsonb,
  happened_at timestamptz not null default now()
);

create or replace function public.log_ledger_change()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.audit_logs(actor, table_name, record_id, action, before_data, after_data)
  values (
    auth.uid(), 'ledger_entries',
    coalesce(new.id, old.id)::text,
    tg_op,
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else null end
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
drop trigger if exists ledger_audit_trigger on public.ledger_entries;
create trigger ledger_audit_trigger
after insert or update or delete on public.ledger_entries
for each row execute procedure public.log_ledger_change();

alter table public.profiles enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "profile self or admins read" on public.profiles;
create policy "profile self or admins read" on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.has_access(array['super_admin','admin'], null));
drop policy if exists "super admins update profiles" on public.profiles;
create policy "super admins update profiles" on public.profiles for update to authenticated
using (public.has_access(array['super_admin'], null))
with check (public.has_access(array['super_admin'], null));
-- SQL privileges are separate from RLS policies; grant only the operations covered by the policies.
grant select, update on public.profiles to authenticated;
drop policy if exists "accounts staff read own institution" on public.ledger_entries;
create policy "accounts staff read own institution" on public.ledger_entries for select to authenticated
using (public.has_access(array['super_admin','accounts_manager','accountant','auditor','mosque_admin','foundation_admin'], institution));
drop policy if exists "accounts staff create pending" on public.ledger_entries;
create policy "accounts staff create pending" on public.ledger_entries for insert to authenticated
with check (
  status = 'pending' and created_by = (select auth.uid())
  and public.has_access(array['super_admin','accounts_manager','accountant'], institution)
);
drop policy if exists "managers approve and edit" on public.ledger_entries;
create policy "managers approve and edit" on public.ledger_entries for update to authenticated
using (public.has_access(array['super_admin','accounts_manager'], institution))
with check (public.has_access(array['super_admin','accounts_manager'], institution));
drop policy if exists "admins read announcements" on public.announcements;
create policy "admins read announcements" on public.announcements for select to authenticated
using (public.has_access(array['super_admin','admin','website_admin','editor'], null));
drop policy if exists "public can read published announcements" on public.announcements;
create policy "public can read published announcements" on public.announcements for select to anon,authenticated using(status='published');
grant select on public.announcements to anon,authenticated;
drop policy if exists "admins create announcements" on public.announcements;
create policy "admins create announcements" on public.announcements for insert to authenticated
with check (created_by = (select auth.uid()) and public.has_access(array['super_admin','admin','website_admin','editor'], null));
drop policy if exists "admins update announcements" on public.announcements;
create policy "admins update announcements" on public.announcements for update to authenticated
using (public.has_access(array['super_admin','admin','website_admin','editor'], null))
with check (public.has_access(array['super_admin','admin','website_admin','editor'], null));
drop policy if exists "admins read audit logs" on public.audit_logs;
create policy "admins read audit logs" on public.audit_logs for select to authenticated
using (public.has_access(array['super_admin','admin','auditor'], null));

-- IMPORTANT: create the first user through Supabase Auth, then promote that exact UUID:
-- update public.profiles set role='super_admin', institution='both' where id='AUTH-USER-UUID';
-- Never expose the service_role key in browser files or GitHub.

-- Homepage content: ten slots for each of three categories.
create table if not exists public.site_content (id uuid primary key default gen_random_uuid(),category text not null check(category in ('article','gallery','video')),slot_number smallint not null check(slot_number between 1 and 10),title text not null check(length(trim(title))>0),body text not null default '',media_url text,source_url text,media_credit text,status text not null default 'draft' check(status in ('draft','published')),created_by uuid not null references auth.users(id),updated_at timestamptz not null default now(),unique(category,slot_number));
create index if not exists site_content_public_idx on public.site_content(category,slot_number) where status='published';
alter table public.site_content enable row level security;
drop policy if exists "public can read published site content" on public.site_content;
create policy "public can read published site content" on public.site_content for select to anon,authenticated using(status='published');
drop policy if exists "website admins manage site content" on public.site_content;
create policy "website admins manage site content" on public.site_content for all to authenticated using(public.has_access(array['super_admin','admin','website_admin','editor'],null)) with check(public.has_access(array['super_admin','admin','website_admin','editor'],null));
grant select on public.site_content to anon,authenticated;
grant insert,update,delete on public.site_content to authenticated;
create or replace function public.guard_public_content_publish()
returns trigger language plpgsql set search_path=public
as $guard$
begin
 if tg_op='DELETE' then
   if old.status='published' and not public.has_access(array['super_admin','admin','website_admin'],null) then
     raise exception 'Only an authorized website approver may remove published content.';
   end if;
   return old;
 end if;
 if tg_op='UPDATE' and old.status='published' and new.status<>'published'
    and not public.has_access(array['super_admin','admin','website_admin'],null) then
   raise exception 'Only an authorized website approver may unpublish content.';
 end if;
 if new.status='published' then
   if tg_op='INSERT' then
     if not public.has_access(array['super_admin','admin','website_admin'],null) then
       raise exception 'Only an authorized website approver may publish content.';
     end if;
   elsif (to_jsonb(new)-'updated_at'-'created_at') is distinct from (to_jsonb(old)-'updated_at'-'created_at') then
     if not public.has_access(array['super_admin','admin','website_admin'],null) then
       raise exception 'Only an authorized website approver may publish content.';
     end if;
   end if;
 end if;
 return new;
end;
$guard$;
drop trigger if exists announcements_publish_guard on public.announcements;
create trigger announcements_publish_guard before insert or update on public.announcements
for each row execute function public.guard_public_content_publish();
drop trigger if exists site_content_publish_guard on public.site_content;
create trigger site_content_publish_guard before insert or update or delete on public.site_content
for each row execute function public.guard_public_content_publish();


-- Accounts extensions: designated funds, budgets and private receipt attachments.
alter table public.ledger_entries add column if not exists fund_category text not null default 'general' check(fund_category in ('general','zakat','sadaqah','orphan','poor_relief','medical','education','construction'));
alter table public.ledger_entries add column if not exists receipt_path text;
create table if not exists public.budgets(
 id uuid primary key default gen_random_uuid(),
 institution text not null check(institution in ('mosque','foundation')),
 budget_month text not null check (budget_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
 category text not null check(length(trim(category))>0),
 planned_amount numeric(14,2) not null check(planned_amount>0),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 unique(institution,budget_month,category)
);
alter table public.budgets enable row level security;
drop policy if exists "accounts read budgets by institution" on public.budgets;
create policy "accounts read budgets by institution" on public.budgets for select to authenticated using(public.has_access(array['super_admin','accounts_manager','accountant','auditor','mosque_admin','foundation_admin'],institution));
drop policy if exists "accounts managers manage budgets" on public.budgets;
drop policy if exists "accounts managers insert budgets" on public.budgets;
create policy "accounts managers insert budgets" on public.budgets for insert to authenticated
with check(public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'],institution) and created_by=(select auth.uid()));
drop policy if exists "accounts managers update budgets" on public.budgets;
create policy "accounts managers update budgets" on public.budgets for update to authenticated
using(public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'],institution))
with check(public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'],institution));
grant select,insert,update on public.ledger_entries to authenticated;
grant select,insert,update on public.budgets to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('private-receipts','private-receipts',false,5242880,array['application/pdf','image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
-- Public display assets; only website approvers can upload/manage files.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('site-media','site-media',true,10485760,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict(id) do update set public=true,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif'];
drop policy if exists "site media public read" on storage.objects;
drop policy if exists "site media admins list" on storage.objects;
create policy "site media admins list" on storage.objects for select to authenticated
using(bucket_id='site-media' and public.has_access(array['super_admin','admin','website_admin'],null));
drop policy if exists "site media approvers upload" on storage.objects;
create policy "site media approvers upload" on storage.objects for insert to authenticated
with check(bucket_id='site-media' and owner_id=(select auth.uid())::text and public.has_access(array['super_admin','admin','website_admin'],null));
drop policy if exists "site media approvers update" on storage.objects;
create policy "site media approvers update" on storage.objects for update to authenticated
using(bucket_id='site-media' and public.has_access(array['super_admin','admin','website_admin'],null))
with check(bucket_id='site-media' and public.has_access(array['super_admin','admin','website_admin'],null));
drop policy if exists "site media approvers delete" on storage.objects;
create policy "site media approvers delete" on storage.objects for delete to authenticated
using(bucket_id='site-media' and public.has_access(array['super_admin','admin','website_admin'],null));

drop policy if exists "accounts upload own institution receipts" on storage.objects;
create policy "accounts upload own institution receipts" on storage.objects for insert to authenticated with check(bucket_id='private-receipts' and public.has_access(array['super_admin','accounts_manager','accountant'],split_part(name,'/',1)));
drop policy if exists "accounts read institution receipts" on storage.objects;
create policy "accounts read institution receipts" on storage.objects for select to authenticated using(bucket_id='private-receipts' and public.has_access(array['super_admin','accounts_manager','accountant','auditor','mosque_admin','foundation_admin'],split_part(name,'/',1)));
create or replace function public.receipt_is_unlinked(target_path text)
returns boolean language sql stable security definer set search_path=public
as $receipt$
 select not exists(select 1 from public.ledger_entries where receipt_path=target_path);
$receipt$;
revoke all on function public.receipt_is_unlinked(text) from public;
grant execute on function public.receipt_is_unlinked(text) to authenticated;
drop policy if exists "accounts delete unlinked own receipts" on storage.objects;
create policy "accounts delete unlinked own receipts" on storage.objects for delete to authenticated
using(bucket_id='private-receipts' and owner_id=auth.uid()::text
 and public.has_access(array['super_admin','accounts_manager','accountant'],split_part(name,'/',1))
 and public.receipt_is_unlinked(name));

-- Preserve the audit trail: posted ledger rows cannot be deleted or silently edited.
create or replace function public.protect_ledger_history() returns trigger language plpgsql set search_path=public as $$
begin
 if tg_op='DELETE' then raise exception 'Ledger entries cannot be deleted; use a correcting entry.'; end if;
 if old.status in ('approved','rejected') then raise exception 'Finalized ledger entries are immutable; create a correcting entry.'; end if;
 if new.institution<>old.institution or new.created_by<>old.created_by then raise exception 'Institution and creator cannot be changed.'; end if;
 if new.status not in ('pending','approved','rejected') then raise exception 'Invalid ledger status.'; end if;
 if new.status in ('approved','rejected') then
   if new.entry_type<>old.entry_type or new.entry_date<>old.entry_date or new.category<>old.category or new.amount<>old.amount or new.payer_or_payee<>old.payer_or_payee or new.payment_method<>old.payment_method or new.reference_no<>old.reference_no or new.note<>old.note or new.fund_category<>old.fund_category or new.receipt_path is distinct from old.receipt_path then
     raise exception 'Review and approve the original entry without changing its financial details.';
   end if;
   if new.approved_by is distinct from auth.uid() or new.approved_at is null then raise exception 'Approval identity and time are required.'; end if;
 end if;
 return new;
end;$$;
drop trigger if exists protect_ledger_history_trigger on public.ledger_entries;
create trigger protect_ledger_history_trigger before update or delete on public.ledger_entries for each row execute function public.protect_ledger_history();
revoke delete on public.ledger_entries from authenticated;


-- Explicit SQL privileges required by the Admin Panel (RLS policies above still enforce roles).
grant select, insert, update on public.announcements to authenticated;
grant select on public.audit_logs to authenticated;
grant select, update on public.profiles to authenticated;


-- Role expansion and structured CRUD for the 60 administration modules.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in (
 'pending','super_admin','mosque_admin','foundation_admin','accountant','manager','editor','auditor','viewer',
 'admin','accounts_manager','website_admin'
));
create table if not exists public.module_records(
 id uuid primary key default gen_random_uuid(),
 module_key text not null check(module_key ~ '^m[0-9]+$'),,
 institution text not null check(institution in ('mosque','foundation','both')),
 title text not null check(length(trim(title)) >= 1),
 data jsonb not null default '{}'::jsonb,
 status text not null default 'draft' check(status in ('draft','pending','approved','published','archived','rejected')),
 created_by uuid not null references auth.users(id),
 approved_by uuid references auth.users(id),
 approved_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists module_records_key_updated_idx on public.module_records(module_key,updated_at desc);
create index if not exists module_records_institution_idx on public.module_records(institution,status);
alter table public.module_records enable row level security;
create or replace function public.module_record_access(target_key text,target_institution text,write_access boolean default false)
returns boolean language sql stable security definer set search_path=public, pg_temp
as $$
 select exists(
  select 1 from public.profiles p
  where p.id=auth.uid()
    and (
      p.role='super_admin'
      or (
        p.role='custom_admin'
        and (p.institution='both' or p.institution=target_institution)
        and exists(
          select 1 from public.admin_module_permissions mp
          where mp.user_id=p.id and mp.module_key=target_key
            and mp.can_view
            and (not write_access or mp.can_write)
        )
      )
      or (substring(target_key from 2)::integer between 1 and 6 and p.role='admin')
      or (target_key='m04' and p.role in ('admin','website_admin','editor') and p.institution in ('both','mosque') and target_institution='mosque')
      or (substring(target_key from 2)::integer between 7 and 20 and p.role in ('admin','website_admin','editor'))
      or (substring(target_key from 2)::integer between 21 and 30 and p.role in ('admin','mosque_admin','manager') and p.institution in ('both','mosque') and target_institution='mosque')
      or (substring(target_key from 2)::integer between 31 and 40 and p.role in ('admin','foundation_admin','manager') and p.institution in ('both','foundation') and target_institution='foundation')
      or (substring(target_key from 2)::integer between 41 and 50 and p.role in ('admin','accounts_manager','accountant') and (p.institution='both' or p.institution=target_institution) and target_institution in ('mosque','foundation'))
      or (target_key='m51' and p.role in ('admin','mosque_admin','accounts_manager','accountant') and p.institution in ('both','mosque') and target_institution='mosque' and (not write_access or p.role='admin'))
      or (substring(target_key from 2)::integer between 52 and 60 and p.role='admin')
      or (target_key='m61' and p.role in ('admin','mosque_admin','manager') and p.institution in ('both','mosque') and target_institution='mosque')
    )
    and (not write_access or p.role not in ('auditor','viewer'))
 );
$$;

create or replace function public.module_record_approval_access(target_key text,target_institution text)
returns boolean language sql stable security definer set search_path=public
as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and
 (p.role='super_admin' or
  (substring(target_key from 2)::integer between 21 and 30 and p.role in ('admin','mosque_admin') and p.institution in ('both','mosque')) or
  (substring(target_key from 2)::integer between 31 and 40 and p.role in ('admin','foundation_admin') and p.institution in ('both','foundation')) or
  (substring(target_key from 2)::integer between 41 and 50 and p.role in ('admin','accounts_manager') and (p.institution='both' or p.institution=target_institution)) or
  (substring(target_key from 2)::integer between 7 and 20 and p.role in ('admin','website_admin'))));
$$;
create or replace function public.guard_module_record_publication()
returns trigger language plpgsql security definer set search_path=public
as $guard$
begin
 if new.status in ('approved','published') then
   if not public.module_record_approval_access(new.module_key,new.institution) then
     raise exception 'Only an authorized approver may approve or publish this record.';
   end if;
   if new.approved_by is distinct from auth.uid() or new.approved_at is null then
     raise exception 'Approval identity and timestamp are required.';
   end if;
 end if;
 return new;
end;
$guard$;
drop trigger if exists module_record_publication_guard on public.module_records;
create trigger module_record_publication_guard before insert or update on public.module_records
for each row execute function public.guard_module_record_publication();
drop policy if exists "module records read by role" on public.module_records;
create policy "module records read by role" on public.module_records for select to authenticated using(public.module_record_access(module_key,institution,false));
drop policy if exists "module records insert by role" on public.module_records;
create policy "module records insert by role" on public.module_records for insert to authenticated with check(public.module_record_access(module_key,institution,true) and created_by=(select auth.uid()) and status in ('draft','pending'));
drop policy if exists "module records update by role" on public.module_records;
create policy "module records update by role" on public.module_records for update to authenticated using(public.module_record_access(module_key,institution,true)) with check(public.module_record_access(module_key,institution,true) and (status not in ('approved','published') or public.module_record_approval_access(module_key,institution)));
drop policy if exists "module records delete by super admin" on public.module_records;
create policy "module records delete by super admin" on public.module_records for delete to authenticated using(public.has_access(array['super_admin'],null));
grant select,insert,update,delete on public.module_records to authenticated;

-- Department administrators may review their own institution's accounts and budgets.
drop policy if exists "managers approve and edit" on public.ledger_entries;
create policy "managers approve and edit" on public.ledger_entries for update to authenticated
using (public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'], institution))
with check (public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'], institution));
drop policy if exists "accounts managers manage budgets" on public.budgets;
create policy "accounts managers manage budgets" on public.budgets for all to authenticated
using (public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'],institution))
with check (public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'],institution) and created_by=auth.uid());

create or replace function public.log_module_record_change()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
 insert into public.audit_logs(actor,table_name,record_id,action,before_data,after_data)
 values(auth.uid(),'module_records',coalesce(new.id,old.id)::text,tg_op,
 case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end,
 case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else null end);
 if tg_op='DELETE' then return old; end if;
 return new;
end;
$$;
drop trigger if exists module_records_audit_trigger on public.module_records;
create trigger module_records_audit_trigger after insert or update or delete on public.module_records
for each row execute function public.log_module_record_change();

-- Least-privilege RPC grants: trigger functions are not public RPC endpoints.
revoke all on function public.create_profile_for_new_user() from public,anon,authenticated;
revoke all on function public.log_ledger_change() from public,anon,authenticated;
revoke all on function public.protect_ledger_history() from public,anon,authenticated;
revoke all on function public.guard_public_content_publish() from public,anon,authenticated;
revoke all on function public.has_access(text[],text) from public,anon;
grant execute on function public.has_access(text[],text) to authenticated;

-- Foreign-key indexes for profiles and financial/content records.
create index if not exists announcements_created_by_idx on public.announcements(created_by);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor);
create index if not exists budgets_created_by_idx on public.budgets(created_by);
create index if not exists ledger_entries_approved_by_idx on public.ledger_entries(approved_by);
create index if not exists ledger_entries_created_by_idx on public.ledger_entries(created_by);
create index if not exists site_content_created_by_idx on public.site_content(created_by);


-- Super Admin controlled Admin dashboard composition.
create table if not exists public.admin_dashboard_settings (
  id text primary key default 'default' check (id = 'default'),
  settings jsonb not null default '{
    "metrics":["income","expense","pending","members","events","tasks","projects","reports"],
    "sections":["shortcuts","finance","upcoming","recent"],
    "quick_modules":["m04","m05","m06","m13","m14","m15","m16","m32","m61","m62","m63","m64","m74"]
  }'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.admin_dashboard_settings enable row level security;
drop policy if exists "authenticated read dashboard settings" on public.admin_dashboard_settings;
create policy "authenticated read dashboard settings"
on public.admin_dashboard_settings for select to authenticated using (true);
drop policy if exists "super admins insert dashboard settings" on public.admin_dashboard_settings;
create policy "super admins insert dashboard settings"
on public.admin_dashboard_settings for insert to authenticated
with check (public.has_access(array['super_admin'], null) and updated_by = (select auth.uid()));
drop policy if exists "super admins update dashboard settings" on public.admin_dashboard_settings;
create policy "super admins update dashboard settings"
on public.admin_dashboard_settings for update to authenticated
using (public.has_access(array['super_admin'], null))
with check (public.has_access(array['super_admin'], null) and updated_by = (select auth.uid()));
grant select, insert, update on public.admin_dashboard_settings to authenticated;

-- Public website display preferences; only Super Admins may change them.
create table if not exists public.site_display_settings (
  id text primary key default 'default' check (id = 'default'),
  menu_font_size integer not null default 13 check (menu_font_size between 10 and 20),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.site_display_settings enable row level security;
drop policy if exists "public can read site display settings" on public.site_display_settings;
create policy "public can read site display settings"
on public.site_display_settings for select to anon, authenticated using (true);
drop policy if exists "super admins insert site display settings" on public.site_display_settings;
create policy "super admins insert site display settings"
on public.site_display_settings for insert to authenticated
with check (public.has_access(array['super_admin'], null) and updated_by = (select auth.uid()));
drop policy if exists "super admins update site display settings" on public.site_display_settings;
create policy "super admins update site display settings"
on public.site_display_settings for update to authenticated
using (public.has_access(array['super_admin'], null))
with check (public.has_access(array['super_admin'], null) and updated_by = (select auth.uid()));
grant select on public.site_display_settings to anon, authenticated;
grant insert, update on public.site_display_settings to authenticated;
insert into public.site_display_settings(id, menu_font_size)
values ('default', 13)
on conflict (id) do nothing;

insert into public.admin_dashboard_settings(id, settings)
values ('default', '{
  "metrics":["income","expense","pending","members","events","tasks","projects","reports"],
  "sections":["shortcuts","finance","upcoming","recent"],
  "quick_modules":["m04","m05","m06","m13","m14","m15","m16","m32","m61","m62","m63","m64","m74"]
}'::jsonb)
on conflict (id) do nothing;
),
 institution text not null check(institution in ('mosque','foundation','both')),
 title text not null check(length(trim(title)) >= 1),
 data jsonb not null default '{}'::jsonb,
 status text not null default 'draft' check(status in ('draft','pending','approved','published','archived','rejected')),
 created_by uuid not null references auth.users(id),
 approved_by uuid references auth.users(id),
 approved_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists module_records_key_updated_idx on public.module_records(module_key,updated_at desc);
create index if not exists module_records_institution_idx on public.module_records(institution,status);
alter table public.module_records enable row level security;
create or replace function public.module_record_access(target_key text,target_institution text,write_access boolean default false)
returns boolean language sql stable security definer set search_path=public, pg_temp
as $$
 select exists(
  select 1 from public.profiles p
  where p.id=auth.uid()
    and (
      p.role='super_admin'
      or (
        p.role='custom_admin'
        and (p.institution='both' or p.institution=target_institution)
        and exists(
          select 1 from public.admin_module_permissions mp
          where mp.user_id=p.id and mp.module_key=target_key
            and mp.can_view
            and (not write_access or mp.can_write)
        )
      )
      or (substring(target_key from 2)::integer between 1 and 6 and p.role='admin')
      or (target_key='m04' and p.role in ('admin','website_admin','editor') and p.institution in ('both','mosque') and target_institution='mosque')
      or (substring(target_key from 2)::integer between 7 and 20 and p.role in ('admin','website_admin','editor'))
      or (substring(target_key from 2)::integer between 21 and 30 and p.role in ('admin','mosque_admin','manager') and p.institution in ('both','mosque') and target_institution='mosque')
      or (substring(target_key from 2)::integer between 31 and 40 and p.role in ('admin','foundation_admin','manager') and p.institution in ('both','foundation') and target_institution='foundation')
      or (substring(target_key from 2)::integer between 41 and 50 and p.role in ('admin','accounts_manager','accountant') and (p.institution='both' or p.institution=target_institution) and target_institution in ('mosque','foundation'))
      or (target_key='m51' and p.role in ('admin','mosque_admin','accounts_manager','accountant') and p.institution in ('both','mosque') and target_institution='mosque' and (not write_access or p.role='admin'))
      or (substring(target_key from 2)::integer between 52 and 60 and p.role='admin')
      or (target_key='m61' and p.role in ('admin','mosque_admin','manager') and p.institution in ('both','mosque') and target_institution='mosque')
    )
    and (not write_access or p.role not in ('auditor','viewer'))
 );
$$;

create or replace function public.module_record_approval_access(target_key text,target_institution text)
returns boolean language sql stable security definer set search_path=public
as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and
 (p.role='super_admin' or
  (substring(target_key from 2)::integer between 21 and 30 and p.role in ('admin','mosque_admin') and p.institution in ('both','mosque')) or
  (substring(target_key from 2)::integer between 31 and 40 and p.role in ('admin','foundation_admin') and p.institution in ('both','foundation')) or
  (substring(target_key from 2)::integer between 41 and 50 and p.role in ('admin','accounts_manager') and (p.institution='both' or p.institution=target_institution)) or
  (substring(target_key from 2)::integer between 7 and 20 and p.role in ('admin','website_admin'))));
$$;
create or replace function public.guard_module_record_publication()
returns trigger language plpgsql security definer set search_path=public
as $guard$
begin
 if new.status in ('approved','published') then
   if not public.module_record_approval_access(new.module_key,new.institution) then
     raise exception 'Only an authorized approver may approve or publish this record.';
   end if;
   if new.approved_by is distinct from auth.uid() or new.approved_at is null then
     raise exception 'Approval identity and timestamp are required.';
   end if;
 end if;
 return new;
end;
$guard$;
drop trigger if exists module_record_publication_guard on public.module_records;
create trigger module_record_publication_guard before insert or update on public.module_records
for each row execute function public.guard_module_record_publication();
drop policy if exists "module records read by role" on public.module_records;
create policy "module records read by role" on public.module_records for select to authenticated using(public.module_record_access(module_key,institution,false));
drop policy if exists "module records insert by role" on public.module_records;
create policy "module records insert by role" on public.module_records for insert to authenticated with check(public.module_record_access(module_key,institution,true) and created_by=(select auth.uid()) and status in ('draft','pending'));
drop policy if exists "module records update by role" on public.module_records;
create policy "module records update by role" on public.module_records for update to authenticated using(public.module_record_access(module_key,institution,true)) with check(public.module_record_access(module_key,institution,true) and (status not in ('approved','published') or public.module_record_approval_access(module_key,institution)));
drop policy if exists "module records delete by super admin" on public.module_records;
create policy "module records delete by super admin" on public.module_records for delete to authenticated using(public.has_access(array['super_admin'],null));
grant select,insert,update,delete on public.module_records to authenticated;

-- Department administrators may review their own institution's accounts and budgets.
drop policy if exists "managers approve and edit" on public.ledger_entries;
create policy "managers approve and edit" on public.ledger_entries for update to authenticated
using (public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'], institution))
with check (public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'], institution));
drop policy if exists "accounts managers manage budgets" on public.budgets;
create policy "accounts managers manage budgets" on public.budgets for all to authenticated
using (public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'],institution))
with check (public.has_access(array['super_admin','accounts_manager','mosque_admin','foundation_admin'],institution) and created_by=auth.uid());

create or replace function public.log_module_record_change()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
 insert into public.audit_logs(actor,table_name,record_id,action,before_data,after_data)
 values(auth.uid(),'module_records',coalesce(new.id,old.id)::text,tg_op,
 case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end,
 case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else null end);
 if tg_op='DELETE' then return old; end if;
 return new;
end;
$$;
drop trigger if exists module_records_audit_trigger on public.module_records;
create trigger module_records_audit_trigger after insert or update or delete on public.module_records
for each row execute function public.log_module_record_change();

-- Least-privilege RPC grants: trigger functions are not public RPC endpoints.
revoke all on function public.create_profile_for_new_user() from public,anon,authenticated;
revoke all on function public.log_ledger_change() from public,anon,authenticated;
revoke all on function public.protect_ledger_history() from public,anon,authenticated;
revoke all on function public.guard_public_content_publish() from public,anon,authenticated;
revoke all on function public.has_access(text[],text) from public,anon;
grant execute on function public.has_access(text[],text) to authenticated;

-- Foreign-key indexes for profiles and financial/content records.
create index if not exists announcements_created_by_idx on public.announcements(created_by);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor);
create index if not exists budgets_created_by_idx on public.budgets(created_by);
create index if not exists ledger_entries_approved_by_idx on public.ledger_entries(approved_by);
create index if not exists ledger_entries_created_by_idx on public.ledger_entries(created_by);
create index if not exists site_content_created_by_idx on public.site_content(created_by);


-- Super Admin controlled Admin dashboard composition.
create table if not exists public.admin_dashboard_settings (
  id text primary key default 'default' check (id = 'default'),
  settings jsonb not null default '{
    "metrics":["income","expense","pending","members","events","tasks","projects","reports"],
    "sections":["shortcuts","finance","upcoming","recent"],
    "quick_modules":["m04","m05","m06","m13","m14","m15","m16","m32","m61","m62","m63","m64","m74"]
  }'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.admin_dashboard_settings enable row level security;
drop policy if exists "authenticated read dashboard settings" on public.admin_dashboard_settings;
create policy "authenticated read dashboard settings"
on public.admin_dashboard_settings for select to authenticated using (true);
drop policy if exists "super admins insert dashboard settings" on public.admin_dashboard_settings;
create policy "super admins insert dashboard settings"
on public.admin_dashboard_settings for insert to authenticated
with check (public.has_access(array['super_admin'], null) and updated_by = (select auth.uid()));
drop policy if exists "super admins update dashboard settings" on public.admin_dashboard_settings;
create policy "super admins update dashboard settings"
on public.admin_dashboard_settings for update to authenticated
using (public.has_access(array['super_admin'], null))
with check (public.has_access(array['super_admin'], null) and updated_by = (select auth.uid()));
grant select, insert, update on public.admin_dashboard_settings to authenticated;
insert into public.admin_dashboard_settings(id, settings)
values ('default', '{
  "metrics":["income","expense","pending","members","events","tasks","projects","reports"],
  "sections":["shortcuts","finance","upcoming","recent"],
  "quick_modules":["m04","m05","m06","m13","m14","m15","m16","m32","m61","m62","m63","m64","m74"]
}'::jsonb)
on conflict (id) do nothing;

-- Website-owned donation information, completely separate from Accounts payment methods.
create table if not exists public.site_donation_payment_options (
  id uuid primary key default gen_random_uuid(),
  method_type text not null check (method_type in ('bkash','rocket','nagad','bank','qr')),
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
    (method_type in ('bkash','rocket','nagad') and coalesce(phone_number,'') <> '')
    or (method_type='bank' and coalesce(account_number,'') <> '')
    or (method_type='qr' and coalesce(qr_image_url,'') like 'https://%')
  ),
  constraint site_donation_payment_qr_https_check check (qr_image_url is null or qr_image_url like 'https://%')
);
create index if not exists site_donation_payment_public_order_idx
  on public.site_donation_payment_options (method_type,is_public,is_active,sort_order,created_at desc);
-- Multiple active and published QR codes are supported; no unique QR constraint.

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
  content_config jsonb not null default '{}'::jsonb,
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
-- Public donation submissions are private until an administrator reviews them.
create table if not exists public.donation_submissions (
 id uuid primary key default gen_random_uuid(),
 donor_name text not null check(length(trim(donor_name)) between 2 and 120),
 donor_phone text,
 fund_category text not null check(length(trim(fund_category)) between 1 and 120),
 amount numeric(12,2) not null check(amount>0 and amount<=10000000),
 payment_method text not null check(payment_method in ('bkash','nagad','rocket','bank','qr')),
 transaction_id text not null check(length(trim(transaction_id)) between 4 and 120),
 note text,
 status text not null default 'pending' check(status in ('pending','verified','rejected')),
 admin_note text,
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
create unique index if not exists donation_submissions_payment_tx_unique on public.donation_submissions(payment_method,lower(trim(transaction_id)));
create index if not exists donation_submissions_status_created_idx on public.donation_submissions(status,created_at desc);
alter table public.donation_submissions enable row level security;
drop policy if exists donation_submissions_public_insert on public.donation_submissions;
create policy donation_submissions_public_insert on public.donation_submissions for insert to anon,authenticated with check (
 status='pending' and length(trim(donor_name)) between 2 and 120
 and length(trim(fund_category)) between 1 and 120 and amount>0 and amount<=10000000
 and payment_method in ('bkash','nagad','rocket','bank','qr')
 and length(trim(transaction_id)) between 4 and 120
 and length(coalesce(donor_phone,''))<=32 and length(coalesce(note,''))<=1000
 and admin_note is null and reviewed_by is null and reviewed_at is null
);
drop policy if exists donation_submissions_admin_read on public.donation_submissions;
create policy donation_submissions_admin_read on public.donation_submissions for select to authenticated using (
 public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',false)
);
drop policy if exists donation_submissions_admin_update on public.donation_submissions;
create policy donation_submissions_admin_update on public.donation_submissions for update to authenticated
 using (public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true))
 with check ((public.has_access(array['super_admin','admin','website_admin'],null) or public.module_record_access('m88','mosque',true)) and status in ('pending','verified','rejected') and (reviewed_by is null or reviewed_by=(select auth.uid())));
grant insert on public.donation_submissions to anon,authenticated;
grant select,update on public.donation_submissions to authenticated;
create or replace function public.guard_donation_submission_review() returns trigger language plpgsql set search_path=public as $
begin
 if new.donor_name is distinct from old.donor_name or new.donor_phone is distinct from old.donor_phone
 or new.fund_category is distinct from old.fund_category or new.amount is distinct from old.amount
 or new.payment_method is distinct from old.payment_method or new.transaction_id is distinct from old.transaction_id
 or new.note is distinct from old.note or new.created_at is distinct from old.created_at then
 raise exception 'Donation submission details are immutable after submission.';
 end if;
 if new.status is distinct from old.status then
  if new.status not in ('verified','rejected') then raise exception 'Review status must be verified or rejected.'; end if;
  new.reviewed_at=coalesce(new.reviewed_at,now());
 end if;
 return new;
end $;
drop trigger if exists donation_submission_review_guard on public.donation_submissions;
create trigger donation_submission_review_guard before update on public.donation_submissions for each row execute function public.guard_donation_submission_review();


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
