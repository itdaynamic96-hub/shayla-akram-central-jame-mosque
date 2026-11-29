-- Remove application-defined limits on module permissions and written content.
-- The database still enforces valid non-empty values and authorization rules.
alter table public.admin_module_permissions
  drop constraint if exists admin_module_permissions_module_key_check;
alter table public.admin_module_permissions
  add constraint admin_module_permissions_module_key_unbounded_check
    check (module_key ~ '^m[0-9]+
alter table public.module_records
  add constraint module_records_module_key_unbounded_check
    check (module_key ~ '^m[0-9]+$'),
  add constraint module_records_title_nonempty_check
    check (length(trim(title)) >= 1);

create or replace function public.replace_admin_module_permissions(target_user uuid, permission_rows jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if auth.role() <> 'service_role' then
    raise exception 'Only the trusted server function may replace module permissions.';
  end if;
  if permission_rows is null or jsonb_typeof(permission_rows) <> 'array' then
    raise exception 'Invalid module permission list.';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(permission_rows) as item(value)
    where jsonb_typeof(item.value) <> 'object'
       or coalesce(item.value->>'module_key','') !~ '^m[0-9]+$'
  ) then
    raise exception 'Invalid module key in permission list.';
  end if;
  if (
    select count(*) <> count(distinct item.value->>'module_key')
    from jsonb_array_elements(permission_rows) as item(value)
  ) then
    raise exception 'Duplicate module keys are not allowed.';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = target_user and role = 'custom_admin'
  ) then
    raise exception 'Target must be an existing Custom Admin.';
  end if;

  delete from public.admin_module_permissions where user_id = target_user;
  insert into public.admin_module_permissions(user_id,module_key,can_view,can_write,can_approve)
  select target_user,item.value->>'module_key',true,true,true
  from jsonb_array_elements(permission_rows) as item(value);
end;
$function$;
);

alter table public.module_records
  drop constraint if exists module_records_module_key_check,
  drop constraint if exists module_records_title_check;
alter table public.module_records
  add constraint module_records_module_key_unbounded_check
    check (module_key ~ '^m[0-9]+$'),
  add constraint module_records_title_nonempty_check
    check (length(trim(title)) >= 1);

create or replace function public.replace_admin_module_permissions(target_user uuid, permission_rows jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  if auth.role() <> 'service_role' then
    raise exception 'Only the trusted server function may replace module permissions.';
  end if;
  if permission_rows is null or jsonb_typeof(permission_rows) <> 'array' then
    raise exception 'Invalid module permission list.';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(permission_rows) as item(value)
    where jsonb_typeof(item.value) <> 'object'
       or coalesce(item.value->>'module_key','') !~ '^m[0-9]+$'
  ) then
    raise exception 'Invalid module key in permission list.';
  end if;
  if (
    select count(*) <> count(distinct item.value->>'module_key')
    from jsonb_array_elements(permission_rows) as item(value)
  ) then
    raise exception 'Duplicate module keys are not allowed.';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = target_user and role = 'custom_admin'
  ) then
    raise exception 'Target must be an existing Custom Admin.';
  end if;

  delete from public.admin_module_permissions where user_id = target_user;
  insert into public.admin_module_permissions(user_id,module_key,can_view,can_write,can_approve)
  select target_user,item.value->>'module_key',true,true,true
  from jsonb_array_elements(permission_rows) as item(value);
end;
$function$;
