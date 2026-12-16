import { redirect } from "next/navigation";

import { orgPath } from "@/lib/routes";

export default async function OrganizationIndex({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(orgPath(slug));
}
