import { expect, test } from "@playwright/test";

import {
  createOrganizationWithMember,
  linkPath,
  newPassword,
  startProTrial,
  uniqueId,
  waitForMail,
} from "./helpers";

test("an owner signs up, creates an organization, invites a member, starts a trial and reads the audit log", async ({
  page,
}) => {
  const id = uniqueId();
  const email = `owner-${id}@example.test`;
  const invitee = `member-${id}@example.test`;
  const slug = `acme-${id}`;

  await page.goto("/sign-up");
  await page.getByLabel("Full name").fill("Olivia Owner");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(newPassword());
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/check-email/);

  const confirmation = await waitForMail(email, "Confirm your Orgbase email");
  await page.goto(linkPath(confirmation, "/auth/confirm"));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/app\/new/);

  await page.getByLabel("Name", { exact: true }).fill(`Acme ${id}`);
  await page.getByLabel("Address").fill(slug);
  await page.getByPlaceholder("name@company.com").fill(invitee);
  await page.getByPlaceholder("name@company.com").press("Enter");
  await page.getByRole("button", { name: "Create organization" }).click();
  await expect(page).toHaveURL(new RegExp(`/org/${slug}/`));

  const invitation = await waitForMail(invitee, "invited you to");
  expect(linkPath(invitation, "/invite/")).toMatch(/^\/invite\//);

  await page.goto(`/org/${slug}/members`);
  await page.getByRole("link", { name: /Pending invitations/ }).click();
  await expect(page.getByText(invitee)).toBeVisible();

  await startProTrial(slug);
  await page.goto(`/org/${slug}/billing`);
  await expect(page.getByText(/Trial, \d+ days? left/)).toBeVisible();

  await page.goto(`/org/${slug}/audit`);
  await expect(page.getByText(`Invited ${invitee} as Member`)).toBeVisible();
  await expect(page.getByText("Trial started on the Pro plan")).toBeVisible();
});

test("a member cannot open the audit log", async ({ page }) => {
  const slug = `acme-${uniqueId()}`;
  const { member } = await createOrganizationWithMember(slug);

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(member.email);
  await page.getByLabel("Password", { exact: true }).fill(member.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/org\//);

  await page.goto(`/org/${slug}/audit`);
  await expect(
    page.getByRole("heading", { name: "Only owners and admins can see the audit log" }),
  ).toBeVisible();
});
