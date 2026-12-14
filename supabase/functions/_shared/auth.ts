import { forbidden, unauthorized } from "./http.ts";
import { createUserClient } from "./supabase.ts";

export async function requireOwner(req: Request, organizationId: string): Promise<Response | null> {
  if (!req.headers.get("Authorization")) return unauthorized();

  const user = createUserClient(req);
  const { data, error } = await user.auth.getUser();
  if (error || !data.user) return unauthorized();

  const { data: membership } = await user
    .from("memberships")
    .select("role")
    .eq("organization_id", organizationId)
    .eq("user_id", data.user.id)
    .maybeSingle();

  return membership?.role === "owner" ? null : forbidden();
}
