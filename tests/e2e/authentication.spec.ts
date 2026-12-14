import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, username: string, password: string) {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("administrator signs in to the administration interface and logs out", async ({ page }) => {
  await signIn(page, "admin", "admin");

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();
  await expect(page.getByText("Signed in as")).toContainText("IAM Administrator");
  await expect(page.getByText("7 people across 5 departments")).toBeVisible();
  await expect(page.getByText("IAM Administrator", { exact: true })).toHaveCount(1);

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);

  // After logout the administration interface is no longer reachable.
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  expect((await page.request.get("/api/users")).status()).toBe(401);
});

test("ordinary user signs in to the personal page and logs out", async ({ page }) => {
  await signIn(page, "alice", "romano");

  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole("heading", { name: "Welcome, Alice" })).toBeVisible();
  const details = page.locator(".account-details");
  await expect(details).toContainText("Alice Romano");
  await expect(details).toContainText("alice");
  await expect(details).toContainText("alice.romano@example.test");
  await expect(details).toContainText("Engineering");
  await expect(details).toContainText("Software Engineer");
  await expect(details.getByText("ACTIVE", { exact: true })).toBeVisible();

  // An ordinary user cannot open the administration interface.
  await page.goto("/");
  await expect(page).toHaveURL(/\/me$/);
  await page.goto("/users/usr-002");
  await expect(page).toHaveURL(/\/me$/);
  expect((await page.request.get("/api/users/usr-002")).status()).toBe(403);

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/me");
  await expect(page).toHaveURL(/\/login$/);
});

test("invalid credentials do not sign in", async ({ page }) => {
  await signIn(page, "alice", "wrong-password");

  await expect(page.getByRole("alert")).toHaveText("Invalid username or password.");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
  expect((await page.request.get("/api/auth/session")).status()).toBe(401);

  await page.getByLabel("Username").fill("nobody");
  await page.getByLabel("Password").fill("admin");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Invalid username or password.");
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});
