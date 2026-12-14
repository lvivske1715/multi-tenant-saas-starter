create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  name text not null
    check (
      char_length(name) between 1 and 80
      and name !~ '^\s|\s$'
      and name !~ '[[:cntrl:]]'
    ),
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create index projects_organization_id_idx on public.projects (organization_id, created_at desc);
create index projects_created_by_idx on public.projects (created_by);

alter table public.projects enable row level security;

create policy projects_select on public.projects
  for select to authenticated
  using (organization_id in (select private.member_organization_ids()));

create policy projects_insert on public.projects
  for insert to authenticated
  with check (organization_id in (select private.member_organization_ids()));

create policy projects_update on public.projects
  for update to authenticated
  using (organization_id in (select private.member_organization_ids()))
  with check (organization_id in (select private.member_organization_ids()));

create policy projects_delete on public.projects
  for delete to authenticated
  using (organization_id in (select private.member_organization_ids()));

grant select, delete on public.projects to authenticated;
grant insert (organization_id, name) on public.projects to authenticated;
grant update (name) on public.projects to authenticated;
