import { redirect } from "next/navigation";

import { DEFAULT_NEXT, getCurrentUser, SIGN_IN } from "@/server/auth";

export default async function HomePage() {
  const user = await getCurrentUser();
  redirect(user ? DEFAULT_NEXT : SIGN_IN);
}
