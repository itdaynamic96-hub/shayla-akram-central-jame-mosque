-- Persist the public navigation font size with safe public read access.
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
