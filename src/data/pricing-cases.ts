import type { QuoteRequest } from '../api/ShopApiClient';

export interface PricingCase {
  id: string;
  rule: string;
  request: QuoteRequest;
  expected: { subtotal: number; discount: number; shipping: number; tax: number; total: number };
}

/**
 * Pricing oracle.
 * Every expected value below was calculated BY HAND from docs/business-rules.md,
 * not copied from the implementation — otherwise the tests would only prove
 * that the code agrees with itself.
 *
 * Catalog prices: p-100 Keyboard 89.90 · p-101 Mouse 24.50 · p-102 Hub 39.99 · p-103 Monitor 279.00
 */
export const pricingCases: PricingCase[] = [
  {
    id: 'PR-01',
    rule: 'Standard shipping is charged below the free-shipping threshold',
    request: { items: [{ productId: 'p-100', qty: 1 }], shipping: 'standard' },
    // 89.90 merch · ship 5.00 · VAT 89.90*0.21=18.879→18.88 · total 113.78
    expected: { subtotal: 89.9, discount: 0, shipping: 5, tax: 18.88, total: 113.78 },
  },
  {
    id: 'PR-02',
    rule: 'Standard shipping is free when net merchandise >= 100.00',
    request: { items: [{ productId: 'p-100', qty: 2 }], shipping: 'standard' },
    // 179.80 merch · ship 0 · VAT 37.758→37.76 · total 217.56
    expected: { subtotal: 179.8, discount: 0, shipping: 0, tax: 37.76, total: 217.56 },
  },
  {
    id: 'PR-03',
    rule: 'Boundary: 98.00 merchandise stays below the threshold',
    request: { items: [{ productId: 'p-101', qty: 4 }], shipping: 'standard' },
    // 98.00 · ship 5.00 · VAT 20.58 · total 123.58
    expected: { subtotal: 98, discount: 0, shipping: 5, tax: 20.58, total: 123.58 },
  },
  {
    id: 'PR-04',
    rule: 'Volume discount (5%) applies from 5 units of the same product',
    request: { items: [{ productId: 'p-101', qty: 5 }], shipping: 'standard' },
    // gross 122.50 · volume 6.125→6.13 · merch 116.37 · ship 0 · VAT 24.4377→24.44 · total 140.81
    expected: { subtotal: 122.5, discount: 6.13, shipping: 0, tax: 24.44, total: 140.81 },
  },
  {
    id: 'PR-05',
    rule: 'SAVE10 coupon + express shipping (express is never free)',
    request: { items: [{ productId: 'p-102', qty: 1 }, { productId: 'p-101', qty: 1 }], coupon: 'SAVE10', shipping: 'express' },
    // 64.49 · coupon 6.449→6.45 · merch 58.04 · ship 15 · VAT 12.1884→12.19 · total 85.23
    expected: { subtotal: 64.49, discount: 6.45, shipping: 15, tax: 12.19, total: 85.23 },
  },
  {
    id: 'PR-06',
    rule: 'Coupon is applied before the free-shipping threshold is evaluated',
    request: { items: [{ productId: 'p-102', qty: 2 }, { productId: 'p-101', qty: 1 }], coupon: 'SAVE10', shipping: 'standard' },
    // 104.48 · coupon 10.448→10.45 · merch 94.03 (<100) · ship 5 · VAT 19.7463→19.75 · total 118.78
    expected: { subtotal: 104.48, discount: 10.45, shipping: 5, tax: 19.75, total: 118.78 },
  },
  {
    id: 'PR-07',
    rule: 'Volume discount and SAVE10 stack (coupon over the discounted amount)',
    request: { items: [{ productId: 'p-101', qty: 5 }], coupon: 'save10', shipping: 'standard' },
    // 122.50 · volume 6.13 · 116.37 · coupon 11.637→11.64 · merch 104.73 · ship 0 · VAT 21.9933→21.99 · total 126.72
    expected: { subtotal: 122.5, discount: 17.77, shipping: 0, tax: 21.99, total: 126.72 },
  },
  {
    id: 'PR-08',
    rule: 'FREESHIP coupon removes standard shipping; half-up rounding of VAT',
    request: { items: [{ productId: 'p-101', qty: 1 }], coupon: 'FREESHIP', shipping: 'standard' },
    // 24.50 · ship 0 · VAT 5.145→5.15 (half-up) · total 29.65
    expected: { subtotal: 24.5, discount: 0, shipping: 0, tax: 5.15, total: 29.65 },
  },
  {
    id: 'PR-09',
    rule: 'Store pickup has no shipping cost',
    request: { items: [{ productId: 'p-103', qty: 1 }], coupon: 'SAVE10', shipping: 'pickup' },
    // 279.00 · coupon 27.90 · merch 251.10 · VAT 52.731→52.73 · total 303.83
    expected: { subtotal: 279, discount: 27.9, shipping: 0, tax: 52.73, total: 303.83 },
  },
];
