import { test, expect } from '../../src/fixtures';
import { users } from '../../src/data/users';

test.describe('Login', () => {
  test('standard user signs in and sees the catalog @smoke', async ({ loginPage, catalogPage }) => {
    await loginPage.goto();
    await loginPage.login(users.standard);
    await catalogPage.expectLoaded();
    await expect(catalogPage.userName).toHaveText('Standard User');
  });

  test('wrong password shows an accessible error and keeps the user on the form', async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.login({ ...users.standard, password: 'wrong' });
    await expect(page.getByRole('alert')).toHaveText('email or password is incorrect');
    await expect(loginPage.submit).toBeVisible();
  });

  test('locked account cannot sign in', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login(users.locked);
    await expect(loginPage.error).toHaveText('this account is locked');
  });

  test('logging out clears the session and the cart', async ({ loggedIn, loginPage }) => {
    await loggedIn.add('p-101');
    await expect(loggedIn.cartCount).toHaveText('1');
    await loggedIn.logout();
    await expect(loginPage.submit).toBeVisible();
    await expect(loggedIn.cartLink).toBeHidden();
  });
});
