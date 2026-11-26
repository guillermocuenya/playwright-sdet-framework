import { test, expect } from '../../src/fixtures';
import { ShopApiClient } from '../../src/api/ShopApiClient';
import { users } from '../../src/data/users';
import { contractErrors, orderSchema } from '../../src/schemas';

test.describe('Orders API', () => {
  test('creates an order whose total matches the quote @smoke', async ({ authedApi }) => {
    const request = { items: [{ productId: 'p-102', qty: 1 }], shipping: 'express' as const };
    const quote = await (await authedApi.quote(request)).json();

    const res = await authedApi.createOrder(request);
    expect(res.status()).toBe(201);
    const order = await res.json();
    expect(contractErrors(orderSchema, order)).toEqual([]);
    expect(order.quote.total).toBe(quote.total);

    const fetched = await authedApi.getOrder(order.id);
    expect(fetched.status()).toBe(200);
    expect(await fetched.json()).toEqual(order);
  });

  test('placing an order decrements stock', async ({ authedApi, api }) => {
    // p-103 is reserved for this test to avoid races with parallel workers.
    const before = (await (await api.getProduct('p-103')).json()).stock;
    expect((await authedApi.createOrder({ items: [{ productId: 'p-103', qty: 2 }] })).status()).toBe(201);
    const after = (await (await api.getProduct('p-103')).json()).stock;
    expect(after).toBe(before - 2);
  });

  test('a user cannot read another user\'s order (BOLA / IDOR check)', async ({ authedApi, request }) => {
    const order = await (await authedApi.createOrder({ items: [{ productId: 'p-101', qty: 1 }] })).json();
    const intruder = await new ShopApiClient(request).authenticate(users.second);

    const res = await intruder.getOrder(order.id);
    expect(res.status()).toBe(403);
    expect((await res.json()).error.code).toBe('FORBIDDEN');
  });

  test('unknown order id returns 404', async ({ authedApi }) => {
    expect((await authedApi.getOrder('ord_000000000000')).status()).toBe(404);
  });

  test('a failed order does not change stock (atomicity)', async ({ authedApi, api }) => {
    // p-104 is never ordered by any other test, so its stock is stable.
    const before = (await (await api.getProduct('p-104')).json()).stock;
    const res = await authedApi.createOrder({ items: [{ productId: 'p-104', qty: 1 }, { productId: 'p-999', qty: 1 }] });
    expect(res.status()).toBe(422);
    const after = (await (await api.getProduct('p-104')).json()).stock;
    expect(after).toBe(before);
  });
});
