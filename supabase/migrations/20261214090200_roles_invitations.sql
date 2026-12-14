create unique index memberships_one_owner_idx
  on public.memberships (organization_id)
  where role = 'owner';

create function private.keep_an_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.organizations o where o.id = old.organization_id)
    and not exists (
      select 1
      from public.memberships m
      where m.organization_id = old.organization_id
        and m.role = 'owner'
    )
  then
    raise exception 'an organization needs an owner' using errcode = 'OW001';
  end if;

  return null;
end
$$;

revoke execute on function private.keep_an_owner() from public;

create constraint trigger keep_an_owner
  after update of role or delete on public.memberships
  deferrable initially deferred
  for each row
  when (old.role = 'owner')
  execute function private.keep_an_owner();

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  email text not null
    check (
      char_length(email) <= 320
      and email = lower(email)
      and email ~ '^[^@[:space:]]+@[^@[:space:]]+$'
    ),
  role public.membership_role not null check (role <> 'owner'),
  invited_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  declined_at timestamptz,
  check (accepted_at is null or declined_at is null)
);

create unique index invitations_pending_email_idx
  on public.invitations (organization_id, email)
  where accepted_at is null and declined_at is null;

create index invitations_organization_id_idx on public.invitations (organization_id);

create index invitations_email_pending_idx
  on public.invitations (email)
  where accepted_at is null and declined_at is null;

create index invitations_invited_by_idx on public.invitations (invited_by);

alter table public.invitations enable row level security;

create function private.clear_expired_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.invitations i
  where i.organization_id = new.organization_id
    and i.email = new.email
    and i.accepted_at is null
    and i.declined_at is null
    and i.expires_at <= now();
  return new;
end
$$;

revoke execute on function private.clear_expired_invitation() from public;

create trigger clear_expired_invitation
  before insert on public.invitations
  for each row execute function private.clear_expired_invitation();

create function private.invited_organization_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select i.organization_id
  from public.invitations i
  where i.email = lower((select auth.email()))
    and i.accepted_at is null
    and i.declined_at is null
    and i.expires_at > now()
$$;

revoke execute on function private.invited_organization_ids() from public;
grant execute on function private.invited_organization_ids() to authenticated;

drop policy organizations_select on public.organizations;

create policy organizations_select on public.organizations
  for select to authenticated
  using (
    id in (select private.member_organization_ids())
    or id in (select private.invited_organization_ids())
  );

create policy invitations_select on public.invitations
  for select to authenticated
  using (
    organization_id in (select private.organization_ids_with('manage_members'))
    or (
      email = lower((select auth.email()))
      and accepted_at is null
      and declined_at is null
      and expires_at > now()
    )
  );

create policy invitations_insert on public.invitations
  for insert to authenticated
  with check (organization_id in (select private.organization_ids_with('manage_members')));

create policy invitations_delete on public.invitations
  for delete to authenticated
  using (
    organization_id in (select private.organization_ids_with('manage_members'))
    and accepted_at is null
    and declined_at is null
  );

grant select, delete on public.invitations to authenticated;
grant insert (organization_id, email, role) on public.invitations to authenticated;

create function private.caller_role(organization_id uuid)
returns public.membership_role
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.memberships m
  where m.organization_id = caller_role.organization_id
    and m.user_id = (select auth.uid())
$$;

revoke execute on function private.caller_role(uuid) from public;

create function private.claim_invitation(invitation_id uuid)
returns public.invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  invitation public.invitations;
begin
  select i.* into invitation
  from public.invitations i
  where i.id = claim_invitation.invitation_id
    and i.email = lower((select auth.email()))
    and i.accepted_at is null
    and i.declined_at is null
    and i.expires_at > now()
    and exists (
      select 1
      from auth.users u
      where u.id = caller
        and u.email_confirmed_at is not null
        and lower(u.email) = i.email
    )
  for update of i;

  if caller is null or not found then
    raise exception 'invitation not available' using errcode = 'IV001';
  end if;

  return invitation;
end
$$;

revoke execute on function private.claim_invitation(uuid) from public;

create function private.accept_invitation(invitation_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations := private.claim_invitation(invitation_id);
begin
  insert into public.memberships (organization_id, user_id, role)
  values (invitation.organization_id, (select auth.uid()), invitation.role)
  on conflict do nothing;

  update public.invitations i set accepted_at = now() where i.id = invitation.id;

  return (select o.slug from public.organizations o where o.id = invitation.organization_id);
end
$$;

create function private.decline_invitation(invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.invitations := private.claim_invitation(invitation_id);
begin
  update public.invitations i set declined_at = now() where i.id = invitation.id;
end
$$;

create function private.change_member_role(
  organization_id uuid,
  user_id uuid,
  role public.membership_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.memberships;
begin
  if change_member_role.role = 'owner' then
    raise exception 'use transfer_ownership to change the owner' using errcode = 'OW002';
  end if;

  target := private.lock_manageable_member(change_member_role.organization_id, change_member_role.user_id);

  update public.memberships m
  set role = change_member_role.role
  where m.organization_id = target.organization_id
    and m.user_id = target.user_id;
end
$$;

create function private.remove_member(organization_id uuid, user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.memberships := private.lock_manageable_member(remove_member.organization_id, remove_member.user_id);
begin
  delete from public.memberships m
  where m.organization_id = target.organization_id
    and m.user_id = target.user_id;
end
$$;

create function private.leave_organization(organization_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller public.membership_role := private.caller_role(leave_organization.organization_id);
begin
  if caller is null then
    raise exception 'member not found' using errcode = 'P0002';
  end if;

  if caller = 'owner' then
    raise exception 'transfer ownership before leaving' using errcode = 'OW003';
  end if;

  delete from public.memberships m
  where m.organization_id = leave_organization.organization_id
    and m.user_id = (select auth.uid());
end
$$;

create function private.transfer_ownership(organization_id uuid, user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
begin
  perform 1
  from public.organizations o
  where o.id = transfer_ownership.organization_id
  for no key update;

  if private.caller_role(transfer_ownership.organization_id) is distinct from 'owner'
    or transfer_ownership.user_id = caller
  then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.memberships m
    where m.organization_id = transfer_ownership.organization_id
      and m.user_id = transfer_ownership.user_id
  ) then
    raise exception 'member not found' using errcode = 'P0002';
  end if;

  update public.memberships m
  set role = 'admin'
  where m.organization_id = transfer_ownership.organization_id
    and m.user_id = caller;

  update public.memberships m
  set role = 'owner'
  where m.organization_id = transfer_ownership.organization_id
    and m.user_id = transfer_ownership.user_id;
end
$$;

revoke execute on function private.accept_invitation(uuid) from public;
revoke execute on function private.decline_invitation(uuid) from public;
revoke execute on function private.change_member_role(uuid, uuid, public.membership_role) from public;
revoke execute on function private.remove_member(uuid, uuid) from public;
revoke execute on function private.leave_organization(uuid) from public;
revoke execute on function private.transfer_ownership(uuid, uuid) from public;

grant execute on function private.accept_invitation(uuid) to authenticated;
grant execute on function private.decline_invitation(uuid) to authenticated;
grant execute on function private.change_member_role(uuid, uuid, public.membership_role) to authenticated;
grant execute on function private.remove_member(uuid, uuid) to authenticated;
grant execute on function private.leave_organization(uuid) to authenticated;
grant execute on function private.transfer_ownership(uuid, uuid) to authenticated;

create function public.accept_invitation(invitation_id uuid)
returns text
language sql
security invoker
set search_path = ''
begin atomic
  select private.accept_invitation(invitation_id);
end;

create function public.decline_invitation(invitation_id uuid)
returns void
language sql
security invoker
set search_path = ''
begin atomic
  select private.decline_invitation(invitation_id);
end;

create function public.change_member_role(
  organization_id uuid,
  user_id uuid,
  role public.membership_role
)
returns void
language sql
security invoker
set search_path = ''
begin atomic
  select private.change_member_role(organization_id, user_id, role);
end;

create function public.remove_member(organization_id uuid, user_id uuid)
returns void
language sql
security invoker
set search_path = ''
begin atomic
  select private.remove_member(organization_id, user_id);
end;

create function public.leave_organization(organization_id uuid)
returns void
language sql
security invoker
set search_path = ''
begin atomic
  select private.leave_organization(organization_id);
end;

create function public.transfer_ownership(organization_id uuid, user_id uuid)
returns void
language sql
security invoker
set search_path = ''
begin atomic
  select private.transfer_ownership(organization_id, user_id);
end;

revoke execute on function public.accept_invitation(uuid) from public;
revoke execute on function public.decline_invitation(uuid) from public;
revoke execute on function public.change_member_role(uuid, uuid, public.membership_role) from public;
revoke execute on function public.remove_member(uuid, uuid) from public;
revoke execute on function public.leave_organization(uuid) from public;
revoke execute on function public.transfer_ownership(uuid, uuid) from public;

grant execute on function public.accept_invitation(uuid) to authenticated;
grant execute on function public.decline_invitation(uuid) to authenticated;
grant execute on function public.change_member_role(uuid, uuid, public.membership_role) to authenticated;
grant execute on function public.remove_member(uuid, uuid) to authenticated;
grant execute on function public.leave_organization(uuid) to authenticated;
grant execute on function public.transfer_ownership(uuid, uuid) to authenticated;
