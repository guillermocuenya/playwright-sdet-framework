import { test, expect } from '../../src/fixtures';

test.describe('Checkout', () => {
  test('happy path: add to cart, review totals and place the order @smoke', async ({ loggedIn, cartPage, confirmationPage, authedApi }) => {
    await loggedIn.add('p-100');
    await expect(loggedIn.cartCount).toHaveText('1');
    await loggedIn.openCart();
    await cartPage.expectLoaded();

    // PR-01 from the pricing oracle, now verified through the UI.
    await cartPage.expectTotals({ subtotal: '$89.90', discount: '$0.00', shipping: '$5.00', tax: '$18.88', total: '$113.78' });

    await cartPage.placeOrder();
    const orderId = await confirmationPage.expectConfirmed();
    await expect(confirmationPage.total).toHaveText('$113.78');

    // Cross-check UI vs. backend: the order really exists with the same total.
    const order = await (await authedApi.getOrder(orderId)).json();
    expect(order.quote.total).toBe(113.78);
    await expect(loggedIn.cartCount).toHaveText('0');
  });

  test('coupon and shipping changes recalculate totals', async ({ loggedIn, cartPage }) => {
    await loggedIn.add('p-102');
    await loggedIn.add('p-101');
    await loggedIn.openCart();

    await cartPage.chooseShipping('express');
    await cartPage.apply('SAVE10');
    // PR-05 from the pricing oracle.
    await cartPage.expectTotals({ subtotal: '$64.49', discount: '-$6.45', shipping: '$15.00', tax: '$12.19', total: '$85.23' });
  });

  test('changing quantity triggers the volume discount', async ({ loggedIn, cartPage }) => {
    await loggedIn.add('p-101');
    await loggedIn.openCart();
    await cartPage.setQuantity('p-101', 5);
    // PR-04 from the pricing oracle.
    await cartPage.expectTotals({ subtotal: '$122.50', discount: '-$6.13', shipping: '$0.00', tax: '$24.44', total: '$140.81' });
  });

  test('invalid coupon shows an error and blocks the quote', async ({ loggedIn, cartPage }) => {
    await loggedIn.add('p-100');
    await loggedIn.openCart();
    await cartPage.apply('FAKE50');
    await expect(cartPage.error).toHaveText('coupon FAKE50 is not valid');
  });

  test('removing the last item empties the cart and prevents ordering', async ({ loggedIn, cartPage }) => {
    await loggedIn.add('p-100');
    await loggedIn.openCart();
    await cartPage.remove('p-100');
    await expect(cartPage.lines).toHaveCount(0);
    await expect(cartPage.total).toHaveText('—');
    await cartPage.placeOrder();
    await expect(cartPage.error).toHaveText('Your cart is empty');
  });

  test('ordering more units than in stock is rejected', async ({ loggedIn, cartPage }) => {
    await loggedIn.add('p-104');
    await loggedIn.openCart();
    await cartPage.setQuantity('p-104', 4);
    await expect(cartPage.error).toHaveText('only 3 units of p-104 left');
  });
});
