import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/server/auth";

import { AuthCard } from "../components/auth-card";
import { ResetPasswordForm } from "../components/reset-password-form";

export const metadata: Metadata = { title: "Set a new password" };

export default async function ResetPasswordPage() {
  if (!(await getCurrentUser())) {
    redirect("/forgot-password?error=invalid_link");
  }

  return (
    <AuthCard
      title="Set a new password"
      description="You will be signed out on your other devices."
    >
      <ResetPasswordForm />
    </AuthCard>
  );
}
