import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/server/auth";

import { signOutAction } from "../(auth)/actions";

export const metadata: Metadata = { title: "Home" };

export default async function AppPage() {
  const user = await getCurrentUser();

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold tracking-tight">{user?.name ?? "Welcome"}</h1>
      <p className="text-muted-foreground">{user?.email}</p>
      <form action={signOutAction}>
        <Button type="submit" variant="outline" fullWidth={false}>
          Sign out
        </Button>
      </form>
    </main>
  );
}
