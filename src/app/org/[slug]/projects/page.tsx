import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Pagination } from "@/components/pagination";
import { SearchField } from "@/components/search-field";
import { Select } from "@/components/ui/select";
import { displayName } from "@/lib/helpers";
import { orgPath } from "@/lib/routes";
import { getPlanName, getProjectLimit } from "@/lib/team";
import { getOrganizationBySlug, getOrganizationPlan } from "@/server/organizations";
import { requireUser } from "@/server/require-user";

import { ProjectsHeader } from "./components/projects-header";
import { NewProjectButton } from "./components/new-project-button";
import { LIMIT_NOTE_ID, ProjectLimitNotice } from "./components/project-limit-notice";
import { ProjectsEmpty } from "./components/projects-empty";
import { ProjectsTable } from "./components/projects-table";

export const metadata: Metadata = { title: "Projects" };

const PAGE_SIZE = 20;
const WARN_RATIO = 0.8;
const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "name", label: "Name" },
] as const;

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { client, user } = await requireUser();
  const organization = await getOrganizationBySlug(client, user.id, slug);
  if (!organization) notFound();

  const term = (query.q ?? "").trim().slice(0, 100);
  const sort = query.sort === "name" ? "name" : "newest";
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const now = new Date().getTime();

  const pageHref = (target: number) => {
    const search = new URLSearchParams();
    if (term) search.set("q", term);
    if (sort !== "newest") search.set("sort", sort);
    if (target > 1) search.set("page", String(target));
    const suffix = search.toString();
    return orgPath(slug, suffix ? `projects?${suffix}` : "projects");
  };

  let rowsQuery = client
    .from("projects")
    .select("id, name, created_by, created_at", { count: "exact" })
    .eq("organization_id", organization.id);
  if (term) rowsQuery = rowsQuery.ilike("name", `%${escapeLike(term)}%`);
  rowsQuery = (
    sort === "name"
      ? rowsQuery.order("name", { ascending: true }).order("created_at", { ascending: false })
      : rowsQuery.order("created_at", { ascending: false })
  ).range(from, from + PAGE_SIZE - 1);

  const [rowsResult, totalResult, membersResult, { plan, canceledAt }] = await Promise.all([
    rowsQuery,
    term
      ? client
          .from("projects")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", organization.id)
      : null,
    client.rpc("organization_members", { organization_id: organization.id }),
    getOrganizationPlan(client, organization.id),
  ]);
  if (rowsResult.error?.code === "PGRST103") redirect(pageHref(1));
  if (rowsResult.error) throw rowsResult.error;
  if (totalResult?.error) throw totalResult.error;
  if (membersResult.error) throw membersResult.error;

  const matching = rowsResult.count ?? 0;
  if (page > 1 && rowsResult.data.length === 0 && matching > 0) redirect(pageHref(1));
  const total = totalResult ? (totalResult.count ?? 0) : matching;
  const limit = getProjectLimit(plan);
  const planName = getPlanName(plan);
  const names = new Map(membersResult.data.map((member) => [member.user_id, displayName(member)]));
  const rows = rowsResult.data.map((project) => ({
    id: project.id,
    name: project.name,
    createdBy: (project.created_by ? names.get(project.created_by) : undefined) ?? "Former member",
    createdAt: project.created_at,
  }));

  const billingHref = orgPath(slug, "billing");

  const blocked = limit !== null && total >= limit;
  const warning = limit !== null && !blocked && total >= limit * WARN_RATIO;
  const empty = total === 0 && !term;

  if (empty) {
    return (
      <div className="flex max-w-[1000px] flex-col gap-6">
        <ProjectsHeader organizationName={organization.name} />
        <ProjectsEmpty
          organizationId={organization.id}
          organizationName={organization.name}
          slug={slug}
          planName={planName}
          limit={limit}
        />
      </div>
    );
  }

  return (
    <div className="flex max-w-[1000px] flex-col gap-6">
      <ProjectsHeader organizationName={organization.name}>
        <NewProjectButton
          organizationId={organization.id}
          organizationName={organization.name}
          slug={slug}
          total={total}
          limit={limit}
          describedBy={LIMIT_NOTE_ID}
        />
      </ProjectsHeader>

      {limit !== null && (warning || blocked) ? (
        <ProjectLimitNotice
          total={total}
          limit={limit}
          planName={planName}
          organizationName={organization.name}
          canceledAt={plan === "free" ? canceledAt : null}
          billingHref={billingHref}
        />
      ) : null}

      <form method="get" className="flex flex-wrap gap-2">
        <SearchField label="Search projects" placeholder="Search projects" defaultValue={term} />
        <Select name="sort" label="Sort" options={SORTS} defaultValue={sort} />
        <button type="submit" className="sr-only">
          Apply
        </button>
      </form>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        {rows.length === 0 ? (
          <p className="px-6 py-10 text-center text-[14px] text-muted-foreground">
            No projects match “{term}”.
          </p>
        ) : (
          <ProjectsTable
            rows={rows}
            organizationName={organization.name}
            total={total}
            limit={limit}
            now={now}
          />
        )}
        <Pagination
          shown={rows.length}
          total={matching}
          newer={page > 1 ? pageHref(page - 1) : null}
          older={from + PAGE_SIZE < matching ? pageHref(page + 1) : null}
        />
      </section>
    </div>
  );
}
