create table public.audit_log (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations on delete cascade,
  actor_id uuid references auth.users on delete set null,
  actor_email text,
  action text not null
    check (
      action in (
        'member.joined',
        'member.left',
        'member.removed',
        'member.role_changed',
        'ownership.transferred',
        'invitation.sent',
        'invitation.accepted',
        'invitation.declined',
        'invitation.revoked',
        'organization.updated'
      )
    ),
  target_id uuid,
  target text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index audit_log_organization_id_idx on public.audit_log (organization_id, created_at desc);
create index audit_log_actor_id_idx on public.audit_log (actor_id);

alter table public.audit_log enable row level security;

create policy audit_log_select on public.audit_log
  for select to authenticated
  using (organization_id in (select private.organization_ids_with('read_audit_log')));

grant select on public.audit_log to authenticated;

create function private.write_audit(
  organization_id uuid,
  action text,
  target_id uuid,
  target text,
  metadata jsonb default '{}'
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_log (organization_id, actor_id, actor_email, action, target_id, target, metadata)
  select
    write_audit.organization_id,
    (select auth.uid()),
    (select auth.email()),
    write_audit.action,
    write_audit.target_id,
    write_audit.target,
    write_audit.metadata
  where exists (select 1 from public.organizations o where o.id = write_audit.organization_id)
$$;

revoke execute on function private.write_audit(uuid, text, uuid, text, jsonb) from public;

create function private.user_email(user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email::text from auth.users u where u.id = user_email.user_id
$$;

revoke execute on function private.user_email(uuid) from public;

create function private.audit_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit(
      new.organization_id, 'member.joined', new.user_id,
      private.user_email(new.user_id), jsonb_build_object('role', new.role)
    );
  elsif tg_op = 'UPDATE' then
    perform private.write_audit(
      new.organization_id,
      case when new.role = 'owner' then 'ownership.transferred' else 'member.role_changed' end,
      new.user_id,
      private.user_email(new.user_id),
      jsonb_build_object('from', old.role, 'to', new.role)
    );
  else
    perform private.write_audit(
      old.organization_id,
      case when old.user_id = (select auth.uid()) then 'member.left' else 'member.removed' end,
      old.user_id,
      private.user_email(old.user_id),
      jsonb_build_object('role', old.role)
    );
  end if;

  return null;
end
$$;

revoke execute on function private.audit_membership() from public;

create trigger audit_membership
  after insert or delete on public.memberships
  for each row execute function private.audit_membership();

create trigger audit_membership_role
  after update of role on public.memberships
  for each row
  when (old.role is distinct from new.role)
  execute function private.audit_membership();

create function private.audit_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform private.write_audit(
      new.organization_id, 'invitation.sent', new.id, new.email,
      jsonb_build_object('role', new.role)
    );
  elsif tg_op = 'DELETE' then
    if old.accepted_at is null and old.declined_at is null and old.expires_at > now() then
      perform private.write_audit(
        old.organization_id, 'invitation.revoked', old.id, old.email,
        jsonb_build_object('role', old.role)
      );
    end if;
  elsif new.accepted_at is not null and old.accepted_at is null then
    perform private.write_audit(
      new.organization_id, 'invitation.accepted', new.id, new.email,
      jsonb_build_object('role', new.role)
    );
  elsif new.declined_at is not null and old.declined_at is null then
    perform private.write_audit(
      new.organization_id, 'invitation.declined', new.id, new.email,
      jsonb_build_object('role', new.role)
    );
  end if;

  return null;
end
$$;

revoke execute on function private.audit_invitation() from public;

create trigger audit_invitation
  after insert or update or delete on public.invitations
  for each row execute function private.audit_invitation();

create function private.audit_organization()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.write_audit(
    new.id, 'organization.updated', new.id, new.name,
    jsonb_build_object('from', jsonb_build_object('name', old.name, 'slug', old.slug),
                       'to', jsonb_build_object('name', new.name, 'slug', new.slug))
  );
  return null;
end
$$;

revoke execute on function private.audit_organization() from public;

create trigger audit_organization
  after update on public.organizations
  for each row
  when (old.name is distinct from new.name or old.slug is distinct from new.slug)
  execute function private.audit_organization();
