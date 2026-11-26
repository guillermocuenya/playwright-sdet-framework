import { test as base, expect } from '@playwright/test';
import { ShopApiClient } from '../api/ShopApiClient';
import { users } from '../data/users';
import { LoginPage } from '../pages/LoginPage';
import { CatalogPage } from '../pages/CatalogPage';
import { CartPage } from '../pages/CartPage';
import { ConfirmationPage } from '../pages/ConfirmationPage';

interface Fixtures {
  /** API client without a session. */
  api: ShopApiClient;
  /** API client already authenticated as the standard user. */
  authedApi: ShopApiClient;
  loginPage: LoginPage;
  catalogPage: CatalogPage;
  cartPage: CartPage;
  confirmationPage: ConfirmationPage;
  /** Starts the test on the catalog, logged in through the UI. */
  loggedIn: CatalogPage;
}

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(new ShopApiClient(request));
  },
  authedApi: async ({ request }, use) => {
    await use(await new ShopApiClient(request).authenticate(users.standard));
  },
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  catalogPage: async ({ page }, use) => use(new CatalogPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  confirmationPage: async ({ page }, use) => use(new ConfirmationPage(page)),
  loggedIn: async ({ loginPage, catalogPage }, use) => {
    await loginPage.goto();
    await loginPage.login(users.standard);
    await catalogPage.expectLoaded();
    await use(catalogPage);
  },
});

export { expect };
