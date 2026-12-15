import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { APP_NAME } from "@/lib/constants";
import { resolveAppDestination, LAST_ORG_COOKIE } from "@/lib/routes";
import { getMyOrganizations } from "@/server/organizations";
import { requireUser } from "@/server/require-user";

export const metadata = { title: APP_NAME };

export default async function AppPage() {
  const { client, user } = await requireUser();
  const [organizations, store] = await Promise.all([
    getMyOrganizations(client, user.id),
    cookies(),
  ]);
  redirect(resolveAppDestination(organizations, store.get(LAST_ORG_COOKIE)?.value));
}
