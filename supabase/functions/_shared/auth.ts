import { forbidden, unauthorized } from "./http.ts";
import { type Client, createUserClient } from "./supabase.ts";

export type Caller = { id: string; email: string; name: string | null; client: Client };

export async function requireOwner(req: Request, organizationId: string): Promise<Response | null> {
  const caller = await requireUser(req);
  if (caller instanceof Response) return caller;

  const { data: membership } = await caller.client
    .from("memberships")
    .select("role")
    .eq("organization_id", organizationId)
    .eq("user_id", caller.id)
    .maybeSingle();

  return membership?.role === "owner" ? null : forbidden();
}

export async function requireUser(req: Request): Promise<Caller | Response> {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return unauthorized();

  const client = createUserClient(req);
  const { data, error } = await client.auth.getClaims(token);
  if (error || !data?.claims.sub) return unauthorized();

  const name = data.claims.user_metadata?.name;
  return {
    id: data.claims.sub,
    email: data.claims.email ?? "",
    name: typeof name === "string" && name !== "" ? name : null,
    client,
  };
}
