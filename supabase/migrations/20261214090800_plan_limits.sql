create function private.organization_plan(organization_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select p.id
      from public.subscriptions s
      join private.plans p on p.id = s.plan
      where s.organization_id = organization_plan.organization_id
        and s.status in ('active', 'trialing', 'past_due')
      order by p.rank desc
      limit 1
    ),
    'free'
  )
$$;

revoke execute on function private.organization_plan(uuid) from public;

create function private.organization_limits(organization_id uuid)
returns table (seat_limit integer, project_limit integer)
language sql
stable
security definer
set search_path = ''
as $$
  select p.seat_limit, p.project_limit
  from private.plans p
  where p.id = private.organization_plan(organization_limits.organization_id)
$$;

revoke execute on function private.organization_limits(uuid) from public;

create function private.check_invitation_seat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  seat_limit integer;
begin
  if (select auth.uid()) is not null
    and new.organization_id not in (select private.organization_ids_with('manage_members'))
  then
    return new;
  end if;

  perform 1 from public.organizations o where o.id = new.organization_id for no key update;

  select l.seat_limit into seat_limit from private.organization_limits(new.organization_id) l;

  if seat_limit is not null and (
    (select count(*) from public.memberships m where m.organization_id = new.organization_id)
    + (
      select count(*)
      from public.invitations i
      where i.organization_id = new.organization_id
        and i.accepted_at is null
        and i.declined_at is null
        and i.expires_at > now()
        and i.email <> new.email
    )
  ) >= seat_limit then
    raise exception 'seat limit reached' using errcode = 'SL001';
  end if;

  return new;
end
$$;

revoke execute on function private.check_invitation_seat() from public;

create trigger check_invitation_seat
  before insert on public.invitations
  for each row execute function private.check_invitation_seat();

create function private.check_membership_seat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  seat_limit integer;
  member_email text := private.user_email(new.user_id);
begin
  perform 1 from public.organizations o where o.id = new.organization_id for no key update;

  select l.seat_limit into seat_limit from private.organization_limits(new.organization_id) l;

  if seat_limit is not null and (
    (select count(*) from public.memberships m where m.organization_id = new.organization_id)
    + (
      select count(*)
      from public.invitations i
      where i.organization_id = new.organization_id
        and i.accepted_at is null
        and i.declined_at is null
        and i.expires_at > now()
        and i.email <> lower(member_email)
    )
  ) >= seat_limit then
    raise exception 'seat limit reached' using errcode = 'SL001';
  end if;

  return new;
end
$$;

revoke execute on function private.check_membership_seat() from public;

create trigger check_membership_seat
  before insert on public.memberships
  for each row execute function private.check_membership_seat();

create function private.check_project_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  project_limit integer;
begin
  if (select auth.uid()) is not null
    and new.organization_id not in (select private.member_organization_ids())
  then
    return new;
  end if;

  perform 1 from public.organizations o where o.id = new.organization_id for no key update;

  select l.project_limit into project_limit from private.organization_limits(new.organization_id) l;

  if project_limit is not null and (
    select count(*) from public.projects p where p.organization_id = new.organization_id
  ) >= project_limit then
    raise exception 'project limit reached' using errcode = 'PL001';
  end if;

  return new;
end
$$;

revoke execute on function private.check_project_limit() from public;

create trigger check_project_limit
  before insert on public.projects
  for each row execute function private.check_project_limit();
