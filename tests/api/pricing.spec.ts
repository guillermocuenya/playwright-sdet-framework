import { test, expect } from '../../src/fixtures';
import { pricingCases } from '../../src/data/pricing-cases';
import { contractErrors, errorSchema, quoteSchema } from '../../src/schemas';

test.describe('Pricing engine — business rules', () => {
  for (const c of pricingCases) {
    test(`${c.id} ${c.rule}`, async ({ authedApi }) => {
      const res = await authedApi.quote(c.request);
      expect(res.status(), await res.text()).toBe(200);
      const q = await res.json();

      expect(contractErrors(quoteSchema, q)).toEqual([]);
      expect({
        subtotal: q.subtotal,
        discount: q.discount,
        shipping: q.shipping.cost,
        tax: q.tax,
        total: q.total,
      }).toEqual(c.expected);
    });
  }

  test('quote invariants hold: total = subtotal - discount + tax + shipping @smoke', async ({ authedApi }) => {
    for (const c of pricingCases) {
      const q = await (await authedApi.quote(c.request)).json();
      const recomputed = Math.round((q.subtotal - q.discount + q.tax + q.shipping.cost) * 100) / 100;
      expect.soft(q.total, `${c.id} total`).toBe(recomputed);
      const lineSum = Math.round(q.lines.reduce((s: number, l: { gross: number }) => s + l.gross, 0) * 100) / 100;
      expect.soft(q.subtotal, `${c.id} subtotal`).toBe(lineSum);
    }
  });

  test('every applied discount is explained by a modifier', async ({ authedApi }) => {
    const q = await (await authedApi.quote({ items: [{ productId: 'p-101', qty: 5 }], coupon: 'SAVE10' })).json();
    expect(q.modifiers.map((m: { type: string }) => m.type)).toEqual(['VOLUME_DISCOUNT', 'COUPON', 'FREE_SHIPPING_THRESHOLD']);
    const productDiscounts = q.modifiers
      .filter((m: { type: string }) => m.type !== 'FREE_SHIPPING_THRESHOLD')
      .reduce((s: number, m: { amount: number }) => s - m.amount, 0);
    expect(Math.round(productDiscounts * 100) / 100).toBe(q.discount);
  });
});

test.describe('Pricing engine — input validation', () => {
  const invalid = [
    { name: 'empty cart', body: { items: [] }, status: 400, code: 'EMPTY_CART' },
    { name: 'missing items', body: {}, status: 400, code: 'EMPTY_CART' },
    { name: 'zero quantity', body: { items: [{ productId: 'p-100', qty: 0 }] }, status: 400, code: 'INVALID_QTY' },
    { name: 'quantity above limit', body: { items: [{ productId: 'p-101', qty: 21 }] }, status: 400, code: 'INVALID_QTY' },
    { name: 'decimal quantity', body: { items: [{ productId: 'p-100', qty: 1.5 }] }, status: 400, code: 'INVALID_QTY' },
    { name: 'quantity as string', body: { items: [{ productId: 'p-100', qty: '2' }] }, status: 400, code: 'INVALID_QTY' },
    { name: 'unknown product', body: { items: [{ productId: 'p-999', qty: 1 }] }, status: 422, code: 'UNKNOWN_PRODUCT' },
    { name: 'invalid coupon', body: { items: [{ productId: 'p-100', qty: 1 }], coupon: 'FAKE50' }, status: 422, code: 'INVALID_COUPON' },
    { name: 'invalid shipping method', body: { items: [{ productId: 'p-100', qty: 1 }], shipping: 'drone' }, status: 400, code: 'INVALID_SHIPPING' },
    { name: 'more units than stock', body: { items: [{ productId: 'p-104', qty: 4 }] }, status: 409, code: 'OUT_OF_STOCK' },
  ];

  for (const c of invalid) {
    test(`rejects ${c.name} → ${c.status} ${c.code}`, async ({ authedApi }) => {
      const res = await authedApi.quote(c.body);
      expect(res.status()).toBe(c.status);
      const body = await res.json();
      expect(contractErrors(errorSchema, body)).toEqual([]);
      expect(body.error.code).toBe(c.code);
    });
  }
});
