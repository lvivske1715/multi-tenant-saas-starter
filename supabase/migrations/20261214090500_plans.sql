create table private.plans (
  id text primary key,
  seat_limit integer check (seat_limit > 0),
  project_limit integer check (project_limit > 0),
  rank smallint not null unique
);

alter table private.plans enable row level security;

insert into private.plans (id, seat_limit, project_limit, rank)
values ('free', 3, 3, 0), ('pro', 10, 25, 1), ('team', null, null, 2);
