import { expect, type Locator, type Page } from '@playwright/test';

export class CatalogPage {
  readonly heading: Locator;
  readonly cards: Locator;
  readonly cartLink: Locator;
  readonly cartCount: Locator;
  readonly userName: Locator;
  readonly logoutButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Products' });
    this.cards = page.getByTestId('product-card');
    this.cartLink = page.getByTestId('cart-link');
    this.cartCount = page.getByTestId('cart-count');
    this.userName = page.getByTestId('user-name');
    this.logoutButton = page.getByTestId('logout');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.cards.first()).toBeVisible();
  }

  card(productId: string): Locator {
    return this.page.locator(`[data-testid="product-card"][data-product-id="${productId}"]`);
  }

  async add(productId: string, times = 1): Promise<void> {
    const button = this.card(productId).getByTestId('add-to-cart');
    for (let i = 0; i < times; i += 1) await button.click();
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  async logout(): Promise<void> {
    await this.logoutButton.click();
  }
}
