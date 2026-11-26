import { test, expect } from '../../src/fixtures';
import { contractErrors, errorSchema, productListSchema, productSchema } from '../../src/schemas';

test.describe('Products API', () => {
  test('lists the catalog and honours the contract @smoke', async ({ api }) => {
    const res = await api.listProducts();
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    const body = await res.json();
    expect(contractErrors(productListSchema, body)).toEqual([]);
    expect(body.count).toBe(body.items.length);
  });

  test('product ids are unique', async ({ api }) => {
    const { items } = await (await api.listProducts()).json();
    const ids = items.map((p: { id: string }) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('filters by category', async ({ api }) => {
    const { items } = await (await api.listProducts('accessories')).json();
    expect(items.length).toBeGreaterThan(0);
    for (const p of items) expect(p.category).toBe('accessories');
  });

  test('unknown category returns an empty list, not an error', async ({ api }) => {
    const res = await api.listProducts('does-not-exist');
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ items: [], count: 0 });
  });

  test('returns a single product by id', async ({ api }) => {
    const res = await api.getProduct('p-100');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(contractErrors(productSchema, body)).toEqual([]);
    expect(body).toMatchObject({ id: 'p-100', name: 'Mechanical Keyboard', price: 89.9 });
  });

  test('unknown product returns 404 with the error contract', async ({ api }) => {
    const res = await api.getProduct('p-999');
    expect(res.status()).toBe(404);
    const body = await res.json();
    expect(contractErrors(errorSchema, body)).toEqual([]);
    expect(body.error.code).toBe('NOT_FOUND');
  });
});
