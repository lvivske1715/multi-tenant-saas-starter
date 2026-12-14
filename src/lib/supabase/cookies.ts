import type { CookieOptions } from "@supabase/ssr";

export interface CookieToSet {
  name: string;
  value: string;
  options: CookieOptions;
}

export function sessionCookies(appUrl: string, cookies: CookieToSet[]): CookieToSet[] {
  const secure = new URL(appUrl).protocol === "https:";
  return cookies.map((cookie) => ({
    ...cookie,
    options: { ...cookie.options, sameSite: "lax", path: "/", secure },
  }));
}
