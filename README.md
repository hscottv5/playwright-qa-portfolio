# Playwright QA Portfolio

[![Tests](https://github.com/hscottv5/playwright-qa-portfolio/actions/workflows/tests.yml/badge.svg)](https://github.com/hscottv5/playwright-qa-portfolio/actions/workflows/tests.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.63-2EAD33?logo=playwright)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![k6](https://img.shields.io/badge/k6-perf%20smoke-7D64FF?logo=k6&logoColor=white)

A test automation framework built with **Playwright and TypeScript**, covering the UI, the REST API, the database
and performance of a small e-commerce app, and running on every push in **GitHub Actions**.

**[View the latest test report](https://hscottv5.github.io/playwright-qa-portfolio/)** · [CI runs](https://github.com/hscottv5/playwright-qa-portfolio/actions)

![Demo shop under test](docs/products.png)

## What this project shows

| Skill | Where to look |
| --- | --- |
| **UI automation** with the Page Object Model | [`pages/`](pages), [`tests/ui/`](tests/ui) |
| **API testing**: auth, CRUD, status codes, schema checks, negative cases | [`tests/api/`](tests/api) |
| **Data validation with SQL** straight against the database | [`tests/data/db-integrity.spec.ts`](tests/data/db-integrity.spec.ts) |
| **Performance testing** with k6 and pass/fail thresholds | [`perf/smoke.js`](perf/smoke.js) |
| **CI/CD**: type check, tests, reports and perf on every push and pull request | [`.github/workflows/tests.yml`](.github/workflows/tests.yml) |
| **Cross-device coverage**: every UI test runs on desktop Chrome and a Pixel 7 viewport | [`playwright.config.ts`](playwright.config.ts) |

**64 automated tests** across UI (desktop and mobile), API and data layers, running in about 15 seconds locally.

## How the framework is built

```
app/                 The application under test: Express + SQLite demo shop
pages/               Page objects (LoginPage, ProductsPage, CartPage, CheckoutPage)
support/
  fixtures.ts        Custom Playwright fixtures: page objects and a logged-in API client
  api-client.ts      Typed wrapper around the REST API
  test-data.ts       Users, products and shared constants
tests/
  setup/             Logs in once and saves the session for all UI tests
  ui/                Login, cart and checkout flows
  api/               Auth, products and orders endpoints
  data/              SQL integrity rules
perf/smoke.js        k6 load test with latency and error-rate thresholds
```

### Design decisions

- **The app under test lives in the repo.** Public practice sites go down, change, or rate-limit, which makes a suite
  flaky for reasons that have nothing to do with the tests. Running a local app keeps CI deterministic, and it gives
  the tests real access to the database for the SQL checks.
- **Log in once, reuse the session.** A `setup` project logs in through the real UI and saves the browser storage
  state. UI tests start signed in, which keeps them fast without skipping coverage of the login form.
- **Accessible locators first.** Page objects use `getByRole` and `getByLabel`, falling back to `data-testid` only
  where there is no good accessible name. Tests stay readable and break less when markup changes.
- **UI results are checked against the backend.** The checkout test reads the order ID from the confirmation page,
  then fetches it through the API to confirm the total, items and shipping details were really saved.
- **Network mocking for hard-to-reach states.** `page.route()` forces a server error to test how checkout handles it,
  without needing to drain real stock.
- **Data rules as SQL that returns offending rows.** Each integrity check is a query that should return nothing. When
  one fails, the report prints the exact rows that broke the rule, which is what you want when debugging data.
- **Data-driven negative tests.** Invalid forms and bad API payloads are tables of cases looped into separate tests,
  so adding a case is one line.
- **CI-aware config.** Retries, traces, screenshots and videos turn on for failures in CI; `forbidOnly` stops a
  stray `test.only` from passing the build.

## Test coverage

| Area | Examples |
| --- | --- |
| Login | valid user, wrong password, locked account, client-side validation before any API call, auth redirects |
| Cart | catalog matches the API, badge count, totals, remove items, empty state, persists across reload |
| Checkout | full purchase verified through the API, form validation cases, server error handling |
| Auth API | token format, 401 vs 403, no user enumeration (same message for unknown user and wrong password), missing fields |
| Products API | response schema, unique IDs, single lookup, 404s |
| Orders API | create, read, cancel, double-cancel 409, stock decrements, 6 invalid-payload cases |
| Data | totals match line items, no orphan rows, no negative stock, prices match catalog, unique usernames, API writes match DB rows |
| Performance | 10 virtual users for 30s; fails if p95 > 200ms for products, > 400ms for orders, or errors > 1% |

## Running it locally

Requires Node 22.5 or newer.

```bash
npm ci
npx playwright install chromium

npm test                 # everything
npm run test:ui          # UI only (desktop + mobile)
npm run test:api         # API only
npm run test:data        # SQL data checks
npm run test:smoke       # tests tagged @smoke
npm run report           # open the HTML report
```

Playwright starts the app automatically. To click around yourself, run `npm start` and open
<http://localhost:3000> (user `demo_user`, password `Passw0rd!`).

For the performance test, [install k6](https://grafana.com/docs/k6/latest/set-up/install-k6/), start the app,
then run `npm run perf`.

## CI pipeline

Every push and pull request runs three jobs in GitHub Actions:

1. **Playwright**: installs dependencies, type checks, runs all 64 tests, and uploads the HTML report and JUnit XML as
   build artifacts. Failures show up as inline annotations on the pull request.
2. **k6 performance smoke**: starts the app and runs the load test against its thresholds.
3. **Publish report**: on `main`, deploys the HTML report to GitHub Pages so the latest results are one click away.

## About me

I'm a QA and data engineer in New York working toward SDET and QA automation roles. Day to day I build Playwright +
TypeScript suites for web apps, test mobile apps with Appium, and work with SQL and Python on the data side.
This project is a public sample of how I approach test automation; my work code is private.
