create type public.membership_role as enum ('owner', 'admin', 'member');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (
      char_length(name) between 1 and 80
      and name !~ '^\s|\s$'
      and name !~ '[[:cntrl:]]'
    ),
  slug text not null unique
    check (char_length(slug) between 3 and 48 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

create table public.memberships (
  organization_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role public.membership_role not null,
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create index memberships_user_id_idx on public.memberships (user_id);

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;

create function private.member_organization_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.organization_id
  from public.memberships m
  where m.user_id = (select auth.uid())
$$;

revoke execute on function private.member_organization_ids() from public;
grant execute on function private.member_organization_ids() to authenticated;

create type private.capability as enum ('manage_organization', 'manage_members', 'read_audit_log');

create function private.role_has(role public.membership_role, capability private.capability)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case role_has.role
    when 'owner' then true
    when 'admin' then role_has.capability in ('manage_organization', 'manage_members', 'read_audit_log')
    else false
  end
$$;

revoke execute on function private.role_has(public.membership_role, private.capability) from public;

create function private.organization_ids_with(capability private.capability)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.organization_id
  from public.memberships m
  where m.user_id = (select auth.uid())
    and private.role_has(m.role, organization_ids_with.capability)
$$;

revoke execute on function private.organization_ids_with(private.capability) from public;
grant execute on function private.organization_ids_with(private.capability) to authenticated;

create function private.require(organization_id uuid, capability private.capability)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.memberships m
    where m.organization_id = require.organization_id
      and m.user_id = (select auth.uid())
      and private.role_has(m.role, require.capability)
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end
$$;

revoke execute on function private.require(uuid, private.capability) from public;

create function private.lock_manageable_member(organization_id uuid, user_id uuid)
returns public.memberships
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.memberships;
begin
  perform private.require(lock_manageable_member.organization_id, 'manage_members');

  if lock_manageable_member.user_id = (select auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select m.* into target
  from public.memberships m
  where m.organization_id = lock_manageable_member.organization_id
    and m.user_id = lock_manageable_member.user_id
  for update of m;

  if not found then
    raise exception 'member not found' using errcode = 'P0002';
  end if;

  if target.role = 'owner' then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return target;
end
$$;

revoke execute on function private.lock_manageable_member(uuid, uuid) from public;

create function private.add_creator_as_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'organizations can only be created by a signed-in user';
  end if;

  insert into public.memberships (organization_id, user_id, role)
  values (new.id, (select auth.uid()), 'owner');

  return null;
end
$$;

revoke execute on function private.add_creator_as_owner() from public;

create trigger add_creator_as_owner
  after insert on public.organizations
  for each row execute function private.add_creator_as_owner();

create policy organizations_select on public.organizations
  for select to authenticated
  using (id in (select private.member_organization_ids()));

create policy organizations_insert on public.organizations
  for insert to authenticated
  with check (true);

create policy organizations_update on public.organizations
  for update to authenticated
  using (id in (select private.organization_ids_with('manage_organization')))
  with check (id in (select private.organization_ids_with('manage_organization')));

create policy memberships_select on public.memberships
  for select to authenticated
  using (organization_id in (select private.member_organization_ids()));

grant select on public.organizations, public.memberships to authenticated;
grant insert (name, slug) on public.organizations to authenticated;
grant update (name) on public.organizations to authenticated;
