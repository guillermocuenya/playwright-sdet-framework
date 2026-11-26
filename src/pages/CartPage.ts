import { expect, type Locator, type Page } from '@playwright/test';
import type { ShippingMethod } from '../api/ShopApiClient';

export class CartPage {
  readonly lines: Locator;
  readonly shipping: Locator;
  readonly coupon: Locator;
  readonly applyCoupon: Locator;
  readonly error: Locator;
  readonly subtotal: Locator;
  readonly discount: Locator;
  readonly shippingCost: Locator;
  readonly tax: Locator;
  readonly total: Locator;
  readonly placeOrderButton: Locator;

  constructor(private readonly page: Page) {
    this.lines = page.getByTestId('cart-line');
    this.shipping = page.getByLabel('Shipping');
    this.coupon = page.getByLabel('Coupon');
    this.applyCoupon = page.getByTestId('apply-coupon');
    this.error = page.getByTestId('cart-error');
    this.subtotal = page.getByTestId('subtotal');
    this.discount = page.getByTestId('discount');
    this.shippingCost = page.getByTestId('shipping-cost');
    this.tax = page.getByTestId('tax');
    this.total = page.getByTestId('total');
    this.placeOrderButton = page.getByTestId('place-order');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
  }

  line(productId: string): Locator {
    return this.page.locator(`[data-testid="cart-line"][data-product-id="${productId}"]`);
  }

  async setQuantity(productId: string, qty: number): Promise<void> {
    const input = this.line(productId).getByTestId('qty-input');
    await input.fill(String(qty));
    await input.press('Tab');
  }

  async remove(productId: string): Promise<void> {
    await this.line(productId).getByTestId('remove-line').click();
  }

  async chooseShipping(method: ShippingMethod): Promise<void> {
    await this.shipping.selectOption(method);
  }

  async apply(code: string): Promise<void> {
    await this.coupon.fill(code);
    await this.applyCoupon.click();
  }

  async expectTotals(t: { subtotal: string; discount: string; shipping: string; tax: string; total: string }): Promise<void> {
    await expect(this.subtotal).toHaveText(t.subtotal);
    await expect(this.discount).toHaveText(t.discount);
    await expect(this.shippingCost).toHaveText(t.shipping);
    await expect(this.tax).toHaveText(t.tax);
    await expect(this.total).toHaveText(t.total);
  }

  async placeOrder(): Promise<void> {
    await this.placeOrderButton.click();
  }
}
