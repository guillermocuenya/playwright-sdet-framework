import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../src/fixtures';
import type { Page } from '@playwright/test';

/** WCAG 2.1 A/AA automated checks on the key screens. */
async function scan(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
}

test.describe('Accessibility', () => {
  test('login page has no WCAG A/AA violations', async ({ loginPage, page }) => {
    await loginPage.goto();
    expect(await scan(page)).toEqual([]);
  });

  test('catalog has no WCAG A/AA violations', async ({ loggedIn, page }) => {
    await loggedIn.expectLoaded();
    expect(await scan(page)).toEqual([]);
  });

  test('cart has no WCAG A/AA violations', async ({ loggedIn, cartPage, page }) => {
    await loggedIn.add('p-100');
    await loggedIn.openCart();
    await expect(cartPage.total).toHaveText('$113.78');
    expect(await scan(page)).toEqual([]);
  });
});
