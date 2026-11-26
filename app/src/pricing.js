'use strict';

/**
 * Pricing engine for ShopLite.
 * Business rules (documented in docs/business-rules.md):
 *  - Volume discount: 5% off a line when quantity >= 5.
 *  - Coupons: SAVE10 = 10% off the merchandise after volume discounts,
 *             FREESHIP = shipping cost becomes 0.
 *  - Shipping: standard 5.00 (free when net merchandise >= 100.00),
 *              express 15.00, pickup 0.00.
 *  - Tax: 21% VAT over net merchandise (shipping is not taxed).
 *  - All money values are rounded half-up to 2 decimals.
 */

const SHIPPING = { standard: 5, express: 15, pickup: 0 };
const FREE_SHIPPING_THRESHOLD = 100;
const VOLUME_MIN_QTY = 5;
const VOLUME_RATE = 0.05;
const TAX_RATE = 0.21;
const COUPONS = {
  SAVE10: { type: 'percent', value: 0.10 },
  FREESHIP: { type: 'shipping' },
};

// Half-up rounding that is robust to binary floating point (e.g. 5.145 -> 5.15).
const round2 = (n) => Math.round(Number((n * 100).toPrecision(12))) / 100;

class PricingError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function quote({ items, coupon, shipping = 'standard' }, catalog) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new PricingError(400, 'EMPTY_CART', 'items must be a non-empty array');
  }
  if (!Object.prototype.hasOwnProperty.call(SHIPPING, shipping)) {
    throw new PricingError(400, 'INVALID_SHIPPING', `shipping must be one of ${Object.keys(SHIPPING).join(', ')}`);
  }
  let couponRule = null;
  if (coupon !== undefined && coupon !== null && coupon !== '') {
    couponRule = COUPONS[String(coupon).toUpperCase()];
    if (!couponRule) throw new PricingError(422, 'INVALID_COUPON', `coupon ${coupon} is not valid`);
  }

  const modifiers = [];
  const lines = items.map(({ productId, qty }) => {
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
      throw new PricingError(400, 'INVALID_QTY', 'qty must be an integer between 1 and 20');
    }
    const product = catalog.find((p) => p.id === productId);
    if (!product) throw new PricingError(422, 'UNKNOWN_PRODUCT', `product ${productId} does not exist`);
    if (qty > product.stock) throw new PricingError(409, 'OUT_OF_STOCK', `only ${product.stock} units of ${productId} left`);
    const gross = round2(product.price * qty);
    let discount = 0;
    if (qty >= VOLUME_MIN_QTY) {
      discount = round2(gross * VOLUME_RATE);
      modifiers.push({ type: 'VOLUME_DISCOUNT', productId, amount: -discount });
    }
    return { productId, name: product.name, unitPrice: product.price, qty, gross, discount, net: round2(gross - discount) };
  });

  const subtotal = round2(lines.reduce((s, l) => s + l.gross, 0));
  let discount = round2(lines.reduce((s, l) => s + l.discount, 0));
  let merchandise = round2(subtotal - discount);

  if (couponRule && couponRule.type === 'percent') {
    const couponAmount = round2(merchandise * couponRule.value);
    discount = round2(discount + couponAmount);
    merchandise = round2(merchandise - couponAmount);
    modifiers.push({ type: 'COUPON', code: String(coupon).toUpperCase(), amount: -couponAmount });
  }

  let shippingCost = SHIPPING[shipping];
  if (shipping === 'standard' && merchandise >= FREE_SHIPPING_THRESHOLD && shippingCost > 0) {
    modifiers.push({ type: 'FREE_SHIPPING_THRESHOLD', amount: -shippingCost });
    shippingCost = 0;
  }
  if (couponRule && couponRule.type === 'shipping' && shippingCost > 0) {
    modifiers.push({ type: 'COUPON', code: 'FREESHIP', amount: -shippingCost });
    shippingCost = 0;
  }

  const tax = round2(merchandise * TAX_RATE);
  const total = round2(merchandise + tax + shippingCost);
  return { currency: 'USD', lines, subtotal, discount, shipping: { method: shipping, cost: shippingCost }, tax, total, modifiers };
}

module.exports = { quote, PricingError, round2 };
