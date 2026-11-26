# ShopLite — business rules (test basis)

These rules are the **specification** the tests are written against. Expected values in
`src/data/pricing-cases.ts` were calculated by hand from this document.

## Authentication
| ID | Rule |
|---|---|
| AU-1 | `POST /api/auth/login` with valid credentials returns `200` and a bearer token. Email is case-insensitive. |
| AU-2 | Wrong password and unknown user return the **same** `401 INVALID_CREDENTIALS` response (no user enumeration). |
| AU-3 | A locked account returns `423 ACCOUNT_LOCKED`. Missing fields return `400 VALIDATION_ERROR`. |
| AU-4 | Cart and order endpoints require a valid token (`401 UNAUTHORIZED` otherwise). |

## Pricing (`POST /api/cart/quote`)
| ID | Rule |
|---|---|
| PR-A | `subtotal` = Σ unit price × qty. |
| PR-B | **Volume discount:** 5% off a line when qty ≥ 5. |
| PR-C | **Coupons:** `SAVE10` = 10% off merchandise *after* volume discounts · `FREESHIP` = shipping becomes 0 · codes are case-insensitive · unknown code → `422 INVALID_COUPON`. |
| PR-D | **Shipping:** standard 5.00, **free when net merchandise ≥ 100.00** (evaluated after coupons) · express 15.00 (never free by threshold) · pickup 0.00. |
| PR-E | **VAT 21%** over net merchandise; shipping is not taxed. |
| PR-F | `total` = net merchandise + VAT + shipping. Money is rounded **half-up** to 2 decimals at each step. |
| PR-G | Every discount appears in `modifiers` with a negative amount. |
| PR-H | Validation: non-empty `items` (`400 EMPTY_CART`), integer qty 1–20 (`400 INVALID_QTY`), existing product (`422 UNKNOWN_PRODUCT`), qty ≤ stock (`409 OUT_OF_STOCK`), shipping in {standard, express, pickup} (`400 INVALID_SHIPPING`). |

## Orders
| ID | Rule |
|---|---|
| OR-1 | `POST /api/orders` returns `201` with status `CONFIRMED` and the same totals as the quote. |
| OR-2 | Placing an order decrements stock; a rejected order changes nothing (atomic). |
| OR-3 | A user can only read their own orders (`403 FORBIDDEN` otherwise) — BOLA/IDOR protection. |

## Catalog (seed data)
| ID | Product | Price | Stock |
|---|---|---|---|
| p-100 | Mechanical Keyboard | 89.90 | 25 |
| p-101 | Wireless Mouse | 24.50 | 40 |
| p-102 | USB-C Hub | 39.99 | 15 |
| p-103 | 27" Monitor | 279.00 | 6 |
| p-104 | Laptop Stand | 19.99 | 3 |
