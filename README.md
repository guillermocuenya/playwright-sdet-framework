# Playwright SDET Framework

[![CI](https://github.com/guillermocuenya/playwright-sdet-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/guillermocuenya/playwright-sdet-framework/actions/workflows/ci.yml)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)
![axe-core](https://img.shields.io/badge/a11y-axe--core-663399?style=flat-square)

> A production-style test automation framework in **Playwright + TypeScript**: API, contract, end-to-end and accessibility tests against a small e-commerce system, wired into a gated CI pipeline.

**56 automated checks · 3 Playwright projects (API, desktop, mobile) · runs in ~15 s · zero flaky tests across repeated parallel runs.**

📊 **Latest test report:** [guillermocuenya.github.io/playwright-sdet-framework](https://guillermocuenya.github.io/playwright-sdet-framework/)

---

## Why this repo exists

Most automation demos point at a public sandbox site. That makes them flaky (the site changes or goes down) and hides the most important part of the job: **deciding what to test and why**.

Here the system under test — **ShopLite**, a small store with login, catalog, a pricing engine and orders — lives in the repo. Its behaviour is written down as [business rules](docs/business-rules.md), and the tests are derived from that specification. Everything is deterministic and runs on any machine or CI runner.

| System under test (ShopLite) | Test report |
|---|---|
| ![ShopLite cart](docs/img/app.png) | ![Playwright report](docs/img/report.png) |

## What it demonstrates

| Area | How |
|---|---|
| **Test design** | Risk-based coverage, equivalence classes and boundaries (free-shipping threshold at 100.00, qty 1–20, stock limits), data-driven cases |
| **Independent oracle** | Expected prices were [calculated by hand](src/data/pricing-cases.ts) from the spec — never copied from the implementation |
| **API testing** | Typed API client, status codes, error contracts, negative cases, invariants (`total = subtotal − discount + tax + shipping`) |
| **Contract testing** | JSON Schema validation (AJV) on every response — breaking API changes fail the build |
| **Security checks** | No user enumeration on login, token enforcement, **BOLA/IDOR** check (user B can't read user A's order) |
| **Data integrity** | Stock decrement on orders and **atomicity** (a rejected order leaves stock unchanged) |
| **E2E (UI)** | Page Object Model, custom fixtures, accessible locators (`getByRole`, `getByLabel`), UI ↔ API cross-checks |
| **Accessibility** | axe-core scans for WCAG 2.1 A/AA on key screens |
| **Cross-device** | Desktop Chrome + Pixel 7 (smoke) projects |
| **CI/CD quality gates** | Type-check → smoke gate → full regression → HTML report published to GitHub Pages; nightly run; JUnit output |
| **Debuggability** | Traces, screenshots and videos retained on failure |

## Bugs and pitfalls the suite caught while being built

Real findings, kept here because explaining them is part of the job:

1. **Accessibility — WCAG 2.5.3 "Label in Name".** The axe scan flagged the *Add to cart* buttons: their `aria-label` ("Add Wireless Mouse to cart") did not contain the visible text ("Add to cart"), which breaks voice-control users. Fixed in the app; the test now guards it.
2. **Money rounding.** `24.50 × 21% = 5.145` must round half-up to **5.15**, but naive `Math.round(x * 100) / 100` returns 5.14 because of binary floating point. Test case `PR-08` pins the correct behaviour.
3. **False positives in contract tests.** JSON Schema `multipleOf: 0.01` rejected valid amounts like `18.88` for the same floating-point reason. Fixed by configuring AJV's `multipleOfPrecision` — a reminder that a red test is not always a product bug.

## Test strategy

Coverage is prioritised by **risk = business impact × likelihood of failure**:

| Risk | Impact | Where it's tested | Level |
|---|---|---|---|
| Customer is charged the wrong amount | 🔴 High | 9 hand-calculated pricing cases + invariants + UI totals | API + E2E |
| User reads another user's order | 🔴 High | BOLA/IDOR test | API |
| Order oversells stock or half-applies | 🔴 High | Stock decrement + atomicity tests | API |
| Checkout is blocked | 🔴 High | Happy-path E2E (desktop + mobile) — `@smoke` | E2E |
| API contract silently changes | 🟠 Medium | JSON Schema on every response | API |
| Invalid input accepted | 🟠 Medium | 10 validation cases (400/409/422) | API |
| Screens unusable with assistive tech | 🟠 Medium | axe-core WCAG A/AA | a11y |
| Login leaks which accounts exist | 🟠 Medium | Identical responses for wrong password / unknown user | API |

**Test pyramid:** most checks run at the API layer (fast and precise); the UI layer covers user journeys and confirms that what the user sees matches what the backend stored.

## Project structure

```
app/                      System under test (Express API + static UI)
  src/pricing.js          Pricing engine (volume discount, coupons, shipping, VAT)
  src/server.js           REST API: auth, products, cart quote, orders
src/
  api/ShopApiClient.ts    Typed API client (returns raw responses — tests own the assertions)
  pages/                  Page Objects: Login, Catalog, Cart, Confirmation
  fixtures/index.ts       Custom fixtures: api, authedApi, page objects, loggedIn
  data/                   Test users and the hand-calculated pricing oracle
  schemas/                JSON Schemas (API contract) + AJV validator
  global-setup.ts         Resets the SUT to a known state before each run
tests/
  api/                    auth, products, pricing, orders
  e2e/                    login, checkout
  a11y/                   axe-core WCAG scans
docs/business-rules.md    The specification the tests are derived from
.github/workflows/ci.yml  Gated CI pipeline
```

## Run it locally

```bash
npm ci
npx playwright install chromium
npm test                 # everything (starts the app automatically)
npm run test:smoke       # @smoke gate only
npm run test:api         # API layer only
npm run report           # open the HTML report
```

Run the app on its own: `npm start` → http://localhost:3000 (user `standard@shoplite.test` / `Passw0rd!`).

## CI pipeline

```mermaid
flowchart LR
  A[Push / PR / nightly] --> B[Type-check]
  B --> C{"Smoke gate (@smoke)"}
  C -- pass --> D[Full regression: API + E2E + a11y]
  C -- fail --> X[Stop: fast feedback]
  D --> E[HTML report + traces + JUnit]
  E --> F[GitHub Pages report]
```

## How I used AI

This framework was built with AI pair-programming (Claude Code) the way I use it at work: the AI drafts code fast, **I own the test design** — the risk analysis, the business rules, the hand-calculated oracle, and the review of every assertion. Several of the findings above came from questioning generated code, not from accepting it.

---

## Author

**Guillermo Cuenya** — Software Engineer · Senior QA Automation / SDET · Telecommunications Engineer
[LinkedIn](https://www.linkedin.com/in/guillermoadriancuenya/) · [GitHub](https://github.com/guillermocuenya) · [Portfolio](https://guillermocuenya.github.io)
