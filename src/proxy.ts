import type { NextRequest } from "next/server";

import { redirectWithSession, refreshSession } from "@/lib/supabase/proxy";
import { accessRedirect } from "@/server/auth/access";

export async function proxy(request: NextRequest) {
  const { response, signedIn } = await refreshSession(request);
  if (request.method !== "GET" && request.method !== "HEAD") return response;

  const { pathname, search } = request.nextUrl;
  const target = accessRedirect({ pathname, search, signedIn });
  return target ? redirectWithSession(request, target, response) : response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
