import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Pagination } from "@/components/pagination";
import {
  STRIPE_ACTOR,
  actionsForArea,
  actorLabel,
  decodeCursor,
  encodeCursor,
  isAuditArea,
} from "@/lib/audit";
import type { AuditEntry } from "@/lib/audit";
import { displayName } from "@/lib/helpers";
import { orgPath } from "@/lib/routes";
import { canReadAuditLog } from "@/lib/team";
import { getOrganizationBySlug } from "@/server/organizations";
import { requireUser } from "@/server/require-user";

import { AuditFilters } from "./components/audit-filters";
import { AuditTable, toRow } from "./components/audit-table";
import { NoAccess } from "./components/no-access";

export const metadata: Metadata = { title: "Audit log" };

const PAGE_SIZE = 25;
const MS_PER_DAY = 86_400_000;
const DATES = ["7", "30", "90", "all"];

interface Filterable<Self> {
  eq(column: string, value: string): Self;
  in(column: string, values: readonly string[]): Self;
  is(column: string, value: null): Self;
  gte(column: string, value: string): Self;
  or(filters: string): Self;
}

interface Filters {
  organizationId: string;
  actions: readonly string[] | null;
  actor: string | null;
  since: string | null;
  search: string | null;
}

function applyFilters<Q extends Filterable<Q>>(query: Q, filters: Filters): Q {
  let result = query.eq("organization_id", filters.organizationId);
  if (filters.actions) result = result.in("action", filters.actions);
  if (filters.actor === STRIPE_ACTOR) result = result.is("actor_id", null);
  else if (filters.actor) result = result.eq("actor_id", filters.actor);
  if (filters.since) result = result.gte("created_at", filters.since);
  if (filters.search) result = result.or(filters.search);
  return result;
}

function searchFilter(term: string, people: { id: string; text: string }[]) {
  const safe = term.replace(/["\\]/g, " ").trim();
  if (!safe) return null;
  const lowered = safe.toLowerCase();
  const ids = people.filter((person) => person.text.includes(lowered)).map((person) => person.id);
  const parts = [`actor_email.ilike."%${safe}%"`, `target.ilike."%${safe}%"`];
  if (ids.length > 0) parts.push(`actor_id.in.(${ids.join(",")})`);
  return parts.join(",");
}

export default async function AuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    area?: string;
    person?: string;
    date?: string;
    before?: string;
    after?: string;
  }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { client, user } = await requireUser();
  const organization = await getOrganizationBySlug(client, user.id, slug);
  if (!organization) notFound();

  const directory = await client.rpc("organization_members", {
    organization_id: organization.id,
  });
  if (directory.error) throw directory.error;
  const members = directory.data;

  if (!canReadAuditLog(organization.role)) {
    const owner = members.find((member) => member.role === "owner");
    return (
      <NoAccess
        organizationName={organization.name}
        ownerName={owner ? displayName(owner) : "the owner"}
        projectsHref={orgPath(slug, "projects")}
      />
    );
  }

  const term = (query.q ?? "").trim().slice(0, 100);
  const area = isAuditArea(query.area) ? query.area : "all";
  const memberIds = members.map((member) => member.user_id);
  const person =
    query.person === STRIPE_ACTOR || (query.person && memberIds.includes(query.person))
      ? query.person
      : "all";
  const date = DATES.find((value) => value === query.date) ?? "30";
  const before = decodeCursor(query.before);
  const after = before ? null : decodeCursor(query.after);

  const nowMs = new Date().getTime();
  const filters: Filters = {
    organizationId: organization.id,
    actions: area === "all" ? null : actionsForArea(area),
    actor: person === "all" ? null : person,
    since: date === "all" ? null : new Date(nowMs - Number(date) * MS_PER_DAY).toISOString(),
    search: searchFilter(
      term,
      members.map((member) => ({
        id: member.user_id,
        text: `${displayName(member)} ${member.email}`.toLowerCase(),
      })),
    ),
  };

  let rowsQuery = applyFilters(
    client
      .from("audit_log")
      .select("id, action, actor_id, actor_email, target, metadata, created_at"),
    filters,
  );
  if (before) {
    rowsQuery = rowsQuery.or(
      `created_at.lt.${before.createdAt},and(created_at.eq.${before.createdAt},id.lt.${before.id})`,
    );
  }
  if (after) {
    rowsQuery = rowsQuery.or(
      `created_at.gt.${after.createdAt},and(created_at.eq.${after.createdAt},id.gt.${after.id})`,
    );
  }

  const [rowsResult, countResult] = await Promise.all([
    rowsQuery
      .order("created_at", { ascending: Boolean(after) })
      .order("id", { ascending: Boolean(after) })
      .limit(PAGE_SIZE + 1),
    applyFilters(client.from("audit_log").select("id", { count: "exact", head: true }), filters),
  ]);
  if (rowsResult.error) throw rowsResult.error;
  if (countResult.error) throw countResult.error;

  const hasMore = rowsResult.data.length > PAGE_SIZE;
  const page = rowsResult.data.slice(0, PAGE_SIZE);
  if (after) page.reverse();

  const entries: AuditEntry[] = page.map((row) => ({
    id: row.id,
    action: row.action,
    actorId: row.actor_id,
    actorEmail: row.actor_email,
    target: row.target,
    metadata: row.metadata,
    createdAt: row.created_at,
  }));

  const names = new Map(members.map((member) => [member.user_id, displayName(member)]));
  const rows = entries.map((entry) => toRow(entry, actorLabel(entry, names)));

  const first = entries[0];
  const last = entries.at(-1);
  const hasNewer = before ? true : after ? hasMore : false;
  const hasOlder = after ? true : hasMore;

  const pageHref = (cursor: { key: "before" | "after"; value: string }) => {
    const search = new URLSearchParams();
    if (term) search.set("q", term);
    if (area !== "all") search.set("area", area);
    if (person !== "all") search.set("person", person);
    if (date !== "30") search.set("date", date);
    search.set(cursor.key, cursor.value);
    return orgPath(slug, `audit?${search.toString()}`);
  };

  return (
    <div className="flex max-w-[1000px] flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
          Audit log
        </h1>
        <p className="max-w-[640px] text-[14px] text-muted-foreground lg:text-[15px]">
          Every change to members, roles, invitations, billing and settings. Entries cannot be
          edited or deleted.
        </p>
      </div>

      <AuditFilters
        term={term}
        area={area}
        person={person}
        date={date}
        people={[
          ...members.map((member) => ({ value: member.user_id, label: displayName(member) })),
          { value: STRIPE_ACTOR, label: "Stripe" },
        ]}
      />

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        {rows.length === 0 ? (
          <p className="px-6 py-10 text-center text-[14px] text-muted-foreground">
            No entries match these filters.
          </p>
        ) : (
          <AuditTable rows={rows} now={nowMs} />
        )}
        <Pagination
          shown={rows.length}
          total={countResult.count ?? 0}
          noun="entries"
          newer={hasNewer && first ? pageHref({ key: "after", value: encodeCursor(first) }) : null}
          older={hasOlder && last ? pageHref({ key: "before", value: encodeCursor(last) }) : null}
        />
      </section>
    </div>
  );
}
