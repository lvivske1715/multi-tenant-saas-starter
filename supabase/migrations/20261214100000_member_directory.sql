create function private.organization_members(organization_id uuid)
returns table (
  user_id uuid,
  email text,
  name text,
  role public.membership_role,
  joined_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, u.email::text, u.raw_user_meta_data ->> 'name', m.role, m.created_at
  from public.memberships m
  join auth.users u on u.id = m.user_id
  where m.organization_id = organization_members.organization_id
    and m.organization_id in (select private.member_organization_ids())
  order by m.created_at, m.user_id
$$;

revoke execute on function private.organization_members(uuid) from public;
grant execute on function private.organization_members(uuid) to authenticated;

create function public.organization_members(organization_id uuid)
returns table (
  user_id uuid,
  email text,
  name text,
  role public.membership_role,
  joined_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
begin atomic
  select * from private.organization_members(organization_id);
end;

revoke execute on function public.organization_members(uuid) from public;
grant execute on function public.organization_members(uuid) to authenticated;
