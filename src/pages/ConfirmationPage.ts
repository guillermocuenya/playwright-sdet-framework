import { expect, type Locator, type Page } from '@playwright/test';

export class ConfirmationPage {
  readonly orderId: Locator;
  readonly status: Locator;
  readonly total: Locator;

  constructor(private readonly page: Page) {
    this.orderId = page.getByTestId('order-id');
    this.status = page.getByTestId('order-status');
    this.total = page.getByTestId('order-total');
  }

  async expectConfirmed(): Promise<string> {
    await expect(this.page.getByRole('heading', { name: /Order confirmed/ })).toBeVisible();
    await expect(this.status).toHaveText('CONFIRMED');
    await expect(this.orderId).toHaveText(/^ord_[a-f0-9]{12}$/);
    return (await this.orderId.textContent()) ?? '';
  }
}
