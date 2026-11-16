import { test, expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { hash } from 'bcryptjs';
import { testClient } from '../database.mjs';

const prisma = testClient();
const key = randomUUID();
const email = `smoke-${key}@example.test`;
const password = `Smoke-${key}`;
const title = `smoke-${key}`;
let contentKey: string | undefined;

test.beforeAll(async () => {
  await prisma.user.create({ data: { email, passwordHash: await hash(password, 10), role: 'OWNER' } });
});
test.afterAll(async () => {
  try {
    await prisma.contentDocument.deleteMany({ where: { domain: 'thoughts', OR: [
      ...(contentKey ? [{ contentKey }] : []),
      { draft: { path: ['slug'], equals: title } },
      { published: { path: ['slug'], equals: title } },
    ] } });
    await prisma.user.deleteMany({ where: { email } });
  } finally { await prisma.$disconnect(); }
});

async function login(page: Page) {
  await page.goto('/sign-in');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test('owner saves and publishes while anonymous readers only see the published version', async ({ page, browser }) => {
  await page.goto('/admin/thoughts');
  await expect(page).toHaveURL(/\/sign-in/);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('invalid-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Invalid email or password.', { exact: true })).toBeVisible();
  await login(page);
  await page.goto('/admin/thoughts/new');
  await page.locator('.tiptap h1').fill(title);
  await page.locator('.tiptap p').first().fill('Original public paragraph with enough editorial content.');
  await page.getByRole('button', { name: 'Open settings', exact: true }).click();
  await page.getByRole('textbox', { name: /^Slug/ }).fill(title);
  await page.getByRole('textbox', { name: /Cover image URL/ }).fill('/favicon.png');
  await page.getByRole('button', { name: 'Save settings', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/thoughts\/[0-9a-f-]{36}$/);
  contentKey = new URL(page.url()).pathname.split('/').at(-1);
  expect(contentKey).toBeTruthy();
  const anonymous = await browser.newContext();
  const reader = await anonymous.newPage();
  try {
    expect((await reader.goto(`http://localhost:3100/thoughts/${title}`))?.status()).toBe(404);
    await page.goto(`/admin/thoughts/${contentKey}/edit`);
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/thoughts\/[0-9a-f-]{36}$/);
    await reader.goto(`http://localhost:3100/thoughts/${title}`);
    await expect(reader.locator('.ui-detail-rich-text').getByText('Original public paragraph with enough editorial content.', { exact: true })).toBeVisible();
    await page.goto(`/admin/thoughts/${contentKey}/edit`);
    await page.locator('.tiptap p').first().fill('Private revision that must remain invisible to public readers.');
    await expect.poll(() => page.evaluate(() => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    })).toBe(true);
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/thoughts\/[0-9a-f-]{36}$/);
    await reader.reload();
    await expect(reader.locator('.ui-detail-rich-text').getByText('Original public paragraph with enough editorial content.', { exact: true })).toBeVisible();
    await expect(reader.getByText('Private revision that must remain invisible to public readers.', { exact: true })).toHaveCount(0);
    await page.goto(`/admin/thoughts/${contentKey}/edit`);
    await page.getByRole('button', { name: 'Unpublish', exact: true }).click();
    await expect(page.getByText('Thought unpublished.', { exact: true })).toBeVisible();
    expect((await reader.reload())?.status()).toBe(404);
  } finally { await anonymous.close(); }
});

test('theme follows device initialization and explicit keyboard selection survives navigation', async ({ browser }) => {
  for (const scheme of ['light', 'dark'] as const) {
    const context = await browser.newContext({ colorScheme: scheme });
    const page = await context.newPage();
    try {
      await page.goto('http://localhost:3100/sign-in');
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
      const other = scheme === 'light' ? 'dark' : 'light';
      const toggle = page.getByRole('button', { name: `Switch to ${other} theme`, exact: true });
      // Reach the control using the same Tab navigation as a keyboard user.
      for (let index = 0; index < 20 && !(await toggle.evaluate(el => el === document.activeElement)); index++) await page.keyboard.press('Tab');
      await expect(toggle).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.locator('html')).toHaveAttribute('data-theme', other);
      await page.goto('http://localhost:3100/thoughts');
      await expect(page.locator('html')).toHaveAttribute('data-theme', other);
    } finally { await context.close(); }
  }
});
