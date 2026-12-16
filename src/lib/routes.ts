import type { Route } from "next";

export function orgPath(slug: string, section = "projects"): Route {
  return `/org/${slug}/${section}` as Route;
}

export function invitePath(id: string): Route {
  return `/invite/${id}` as Route;
}

export const LAST_ORG_COOKIE = "last_org";
export const NEW_ORG_PATH = "/app/new" as Route;

export function resolveAppDestination(
  organizations: { slug: string }[],
  lastSlug: string | undefined,
) {
  const first = organizations[0];
  if (!first) return NEW_ORG_PATH;
  const remembered = organizations.find((organization) => organization.slug === lastSlug);
  return orgPath((remembered ?? first).slug);
}
