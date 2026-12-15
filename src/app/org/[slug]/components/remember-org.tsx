"use client";

import { useEffect } from "react";

import { LAST_ORG_COOKIE } from "@/lib/routes";

export function RememberOrg({ slug }: { slug: string }) {
  useEffect(() => {
    document.cookie = `${LAST_ORG_COOKIE}=${slug}; path=/; max-age=31536000; samesite=lax`;
  }, [slug]);
  return null;
}
