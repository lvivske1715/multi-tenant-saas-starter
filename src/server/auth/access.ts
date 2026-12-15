export const DEFAULT_NEXT = "/app";
export const SIGN_IN = "/sign-in";

const AUTH_PAGES = new Set([SIGN_IN, "/sign-up", "/forgot-password", "/check-email"]);

const PUBLIC_PAGES = new Set(["/", "/auth/confirm", "/reset-password", ...AUTH_PAGES]);

function isProtected(pathname: string) {
  return !PUBLIC_PAGES.has(pathname);
}

export function accessRedirect({
  pathname,
  search,
  signedIn,
}: {
  pathname: string;
  search: string;
  signedIn: boolean;
}): string | null {
  if (!signedIn && isProtected(pathname)) {
    return `${SIGN_IN}?${new URLSearchParams({ next: pathname + search }).toString()}`;
  }
  if (signedIn && AUTH_PAGES.has(pathname)) return DEFAULT_NEXT;
  return null;
}

const PROBE_ORIGIN = "http://next.invalid";

function hasUnsafeChar(value: string) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code === 0x5c || code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function safeNext(value: string | null | undefined): string {
  if (!value?.startsWith("/") || value.startsWith("//")) return DEFAULT_NEXT;
  if (hasUnsafeChar(value)) return DEFAULT_NEXT;

  let url: URL;
  try {
    url = new URL(value, PROBE_ORIGIN);
  } catch {
    return DEFAULT_NEXT;
  }
  if (url.origin !== PROBE_ORIGIN || url.pathname.startsWith("//")) return DEFAULT_NEXT;

  return url.pathname + url.search + url.hash;
}
