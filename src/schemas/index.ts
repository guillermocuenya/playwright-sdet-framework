import Ajv, { type ValidateFunction } from 'ajv';
import addFormats from 'ajv-formats';

/** JSON Schemas = the API contract. A breaking change in a response fails these tests. */

const money = { type: 'number', minimum: 0, multipleOf: 0.01 };

export const errorSchema = {
  type: 'object',
  required: ['error'],
  additionalProperties: false,
  properties: {
    error: {
      type: 'object',
      required: ['code', 'message'],
      additionalProperties: false,
      properties: { code: { type: 'string', pattern: '^[A-Z_]+$' }, message: { type: 'string', minLength: 1 } },
    },
  },
} as const;

export const productSchema = {
  type: 'object',
  required: ['id', 'name', 'price', 'stock', 'category'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', pattern: '^p-\\d+$' },
    name: { type: 'string', minLength: 1 },
    price: { ...money, exclusiveMinimum: 0 },
    stock: { type: 'integer', minimum: 0 },
    category: { type: 'string' },
  },
} as const;

export const productListSchema = {
  type: 'object',
  required: ['items', 'count'],
  additionalProperties: false,
  properties: { items: { type: 'array', items: productSchema }, count: { type: 'integer', minimum: 0 } },
} as const;

export const quoteSchema = {
  type: 'object',
  required: ['currency', 'lines', 'subtotal', 'discount', 'shipping', 'tax', 'total', 'modifiers'],
  additionalProperties: false,
  properties: {
    currency: { const: 'USD' },
    lines: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['productId', 'name', 'unitPrice', 'qty', 'gross', 'discount', 'net'],
        additionalProperties: false,
        properties: {
          productId: { type: 'string' },
          name: { type: 'string' },
          unitPrice: money,
          qty: { type: 'integer', minimum: 1, maximum: 20 },
          gross: money,
          discount: money,
          net: money,
        },
      },
    },
    subtotal: money,
    discount: money,
    shipping: {
      type: 'object',
      required: ['method', 'cost'],
      additionalProperties: false,
      properties: { method: { enum: ['standard', 'express', 'pickup'] }, cost: money },
    },
    tax: money,
    total: money,
    modifiers: {
      type: 'array',
      items: {
        type: 'object',
        required: ['type', 'amount'],
        properties: {
          type: { enum: ['VOLUME_DISCOUNT', 'COUPON', 'FREE_SHIPPING_THRESHOLD'] },
          amount: { type: 'number', maximum: 0 },
        },
      },
    },
  },
} as const;

export const orderSchema = {
  type: 'object',
  required: ['id', 'userId', 'status', 'createdAt', 'quote'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', pattern: '^ord_[a-f0-9]{12}$' },
    userId: { type: 'string' },
    status: { const: 'CONFIRMED' },
    createdAt: { type: 'string', format: 'date-time' },
    quote: quoteSchema,
  },
} as const;

// multipleOfPrecision avoids false failures from binary floats (e.g. 18.88 % 0.01).
const ajv = new Ajv({ allErrors: true, strict: false, multipleOfPrecision: 6 });
addFormats(ajv);
const cache = new Map<object, ValidateFunction>();

/** Returns a readable list of contract violations (empty array = valid). */
export function contractErrors(schema: object, data: unknown): string[] {
  let validate = cache.get(schema);
  if (!validate) {
    validate = ajv.compile(schema);
    cache.set(schema, validate);
  }
  return validate(data) ? [] : (validate.errors ?? []).map((e) => `${e.instancePath || '(root)'} ${e.message}`);
}
