create table private.billing_customers (
  organization_id uuid primary key references public.organizations on delete cascade,
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now()
);

alter table private.billing_customers enable row level security;

alter table public.organizations add column trial_used_at timestamptz;

create table public.subscriptions (
  id text primary key,
  organization_id uuid not null references public.organizations on delete cascade,
  plan text not null references private.plans,
  interval text not null check (interval in ('month', 'year')),
  status text not null
    check (
      status in (
        'incomplete',
        'incomplete_expired',
        'trialing',
        'active',
        'past_due',
        'canceled',
        'unpaid',
        'paused'
      )
    ),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  trial_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_organization_id_idx on public.subscriptions (organization_id);

alter table public.subscriptions enable row level security;

create policy subscriptions_select on public.subscriptions
  for select to authenticated
  using (organization_id in (select private.member_organization_ids()));

grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;

create function private.billing_customer_for_organization(organization_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select c.stripe_customer_id
  from private.billing_customers c
  where c.organization_id = billing_customer_for_organization.organization_id
$$;

revoke execute on function private.billing_customer_for_organization(uuid) from public;
grant execute on function private.billing_customer_for_organization(uuid) to service_role;

create function public.billing_customer_for_organization(organization_id uuid)
returns text
language sql
stable
security invoker
set search_path = ''
begin atomic
  select private.billing_customer_for_organization(billing_customer_for_organization.organization_id);
end;

revoke execute on function public.billing_customer_for_organization(uuid) from public;
grant execute on function public.billing_customer_for_organization(uuid) to service_role;

create function private.billing_organization_for_customer(stripe_customer_id text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.organization_id
  from private.billing_customers c
  where c.stripe_customer_id = billing_organization_for_customer.stripe_customer_id
$$;

revoke execute on function private.billing_organization_for_customer(text) from public;
grant execute on function private.billing_organization_for_customer(text) to service_role;

create function public.billing_organization_for_customer(stripe_customer_id text)
returns uuid
language sql
stable
security invoker
set search_path = ''
begin atomic
  select private.billing_organization_for_customer(billing_organization_for_customer.stripe_customer_id);
end;

revoke execute on function public.billing_organization_for_customer(text) from public;
grant execute on function public.billing_organization_for_customer(text) to service_role;

create function private.link_billing_customer(organization_id uuid, stripe_customer_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.billing_customers (organization_id, stripe_customer_id)
  values (link_billing_customer.organization_id, link_billing_customer.stripe_customer_id)
  on conflict do nothing;

  return (
    select c.stripe_customer_id
    from private.billing_customers c
    where c.organization_id = link_billing_customer.organization_id
  );
end
$$;

revoke execute on function private.link_billing_customer(uuid, text) from public;
grant execute on function private.link_billing_customer(uuid, text) to service_role;

create function public.link_billing_customer(organization_id uuid, stripe_customer_id text)
returns text
language sql
security invoker
set search_path = ''
begin atomic
  select private.link_billing_customer(link_billing_customer.organization_id, link_billing_customer.stripe_customer_id);
end;

revoke execute on function public.link_billing_customer(uuid, text) from public;
grant execute on function public.link_billing_customer(uuid, text) to service_role;

create function private.sync_subscription(subscription jsonb, fetched_at timestamptz)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  incoming public.subscriptions := jsonb_populate_record(null::public.subscriptions, subscription);
  previous public.subscriptions;
  stored public.subscriptions;
  action text;
begin
  perform pg_advisory_xact_lock(hashtextextended(incoming.id, 0));

  select s.* into previous from public.subscriptions s where s.id = incoming.id;

  insert into public.subscriptions as s (
    id, organization_id, plan, interval, status,
    current_period_end, cancel_at_period_end, canceled_at, trial_end, updated_at
  )
  values (
    incoming.id, incoming.organization_id, incoming.plan, incoming.interval, incoming.status,
    incoming.current_period_end, incoming.cancel_at_period_end, incoming.canceled_at,
    incoming.trial_end, sync_subscription.fetched_at
  )
  on conflict (id) do update
    set plan = excluded.plan,
        interval = excluded.interval,
        status = excluded.status,
        current_period_end = excluded.current_period_end,
        cancel_at_period_end = excluded.cancel_at_period_end,
        canceled_at = excluded.canceled_at,
        trial_end = excluded.trial_end,
        updated_at = excluded.updated_at
    where s.updated_at <= excluded.updated_at
  returning s.* into stored;

  if incoming.trial_end is not null then
    update public.organizations o
    set trial_used_at = now()
    where o.id = incoming.organization_id
      and o.trial_used_at is null;
  end if;

  if stored.id is null then
    return false;
  end if;

  action := case
    when previous.id is null then 'subscription.created'
    when stored.status = 'canceled' and previous.status <> 'canceled' then 'subscription.canceled'
    when (stored.plan, stored.interval, stored.status, stored.cancel_at_period_end)
      is distinct from (previous.plan, previous.interval, previous.status, previous.cancel_at_period_end)
      then 'subscription.updated'
  end;

  if action is not null then
    perform private.write_audit(
      stored.organization_id,
      action,
      null,
      stored.plan,
      jsonb_build_object(
        'subscription_id', stored.id,
        'interval', stored.interval,
        'status', stored.status,
        'cancel_at_period_end', stored.cancel_at_period_end
      ) || case
        when previous.id is null then '{}'::jsonb
        else jsonb_build_object(
          'from', jsonb_build_object(
            'plan', previous.plan,
            'interval', previous.interval,
            'status', previous.status
          )
        )
      end
    );
  end if;

  return true;
end
$$;

revoke execute on function private.sync_subscription(jsonb, timestamptz) from public;
grant execute on function private.sync_subscription(jsonb, timestamptz) to service_role;

create function public.sync_subscription(subscription jsonb, fetched_at timestamptz)
returns boolean
language sql
security invoker
set search_path = ''
begin atomic
  select private.sync_subscription(sync_subscription.subscription, sync_subscription.fetched_at);
end;

revoke execute on function public.sync_subscription(jsonb, timestamptz) from public;
grant execute on function public.sync_subscription(jsonb, timestamptz) to service_role;
