create function private.organization_seat_usage(organization_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when organization_seat_usage.organization_id in (select private.member_organization_ids()) then (
      (
        select count(*)
        from public.memberships m
        where m.organization_id = organization_seat_usage.organization_id
      )
      + (
        select count(*)
        from public.invitations i
        where i.organization_id = organization_seat_usage.organization_id
          and i.accepted_at is null
          and i.declined_at is null
          and i.expires_at > now()
      )
    )::integer
  end
$$;

revoke execute on function private.organization_seat_usage(uuid) from public;
grant execute on function private.organization_seat_usage(uuid) to authenticated;

create function public.organization_seat_usage(organization_id uuid)
returns integer
language sql
stable
security invoker
set search_path = ''
begin atomic
  select private.organization_seat_usage(organization_id);
end;

revoke execute on function public.organization_seat_usage(uuid) from public;
grant execute on function public.organization_seat_usage(uuid) to authenticated;
