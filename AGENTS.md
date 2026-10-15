# AGENTS.md — FinanceAccounting

Notes for working on this repo. Read this before making changes.

## What this is

Full-stack double-entry accounting app. React + Vite + MUI frontend, Express + Sequelize backend, MySQL.

```
backend/     Express API, Sequelize models, postings + journal + report services
  src/services/postingService?  (none — see journalService + accountingService)
  src/services/journalService.js   DRAFT lifecycle + the ONLY write validator
  src/services/accountingService.js automated postings (delegates to journalService)
  src/services/accountResolver.js  key -> account mapping (system accounts)
  src/migrations.js               idempotent column migrations, run at boot
  test/                           node:test integration suite (sqlite in-memory)
frontend/    Vite React SPA, routing in src/App.jsx, pages/ + components/
database/    bootstrap.sql
docs/        PROJECT_PLAN.md
launch.sh stop.sh status.sh   service control; logs + PIDs in .run/
```

## Running it

```bash
./launch.sh          # backend :3000, vite :5173
./status.sh          # ONLINE/OFFLINE + PID freshness
./stop.sh
```

Manual: `cd backend && npm run dev` · `cd frontend && npm start` (port `npm run build && npm run preview`).

Backend serves `http://localhost:3000/api`. Frontend calls it via `VITE_API_URL`
(default `http://localhost:3000/api`, see `frontend/.env.example`).

Database config is in `backend/.env` (template `.env.example`). MySQL must be running.
**Never commit real DB passwords or JWT secrets.**

## Commands

| Task | Command |
|---|---|
| Frontend build | `cd frontend && npm run build` |
| Frontend lint | `cd frontend && npm run lint` — **currently broken, see Gotchas** |
| Prisma Studio | `cd backend && npm run prisma:studio` |
| Backend tests | `cd backend && npm test` |
| Seed/reset | `backend/reset-data.js`, `backend/reset-non-account-data.js`, `backend/clear-data.js` |

No test suite exists. Verify changes with `npm run build` plus manual/API checks.

## Architecture notes that matter

**Balances are never stored.** The `accounts` table has NO `balance` column. Every
balance is computed on demand in `backend/src/services/reportService.js` by joining
`journal_entry_details` → `journal_entries` and filtering `status = 'POSTED'`.

Consequences:
- Only `POSTED` entries affect balances/ledgers/reports. `DRAFT` is invisible to all reporting.
- Posting is *only* a status flip (`journalService.postJournal`). It mutates no balances —
  so there is nothing to "not update"; if a balance looks wrong, the query is wrong.
- `balances()` returns **only accounts that appear in posted details**. Accounts with zero
  posted activity are omitted entirely (so a Trial Balance won't list them as 0.00).

**Ledger sign conventions** (`reportService.js`) — inconsistent by design, don't "fix":
- `balances()` → `balance = debit - credit` for every account type.
- `accountLedger()` running balance → always `debit - credit` (even for REVENUE).
- `accountLedger().totals.net` → `credit - debit` for REVENUE/LIABILITY/EQUITY.
- Income statement → REVENUE `credit-debit`, EXPENSE `debit-credit`.
- Balance sheet → ASSET `debit-credit`, LIABILITY/EQUITY `credit-debit`, + `netIncome` as retained earnings.
- `date` is `DATEONLY`. Date filters accept `?from=&to=` as `YYYY-MM-DD`.

**Journal validation** (`journalService.validateDetails`): ≥2 lines, each line has an
account and exactly one positive debit-or-credit (never both), no zero/zero lines,
accounts must exist and be `is_active`, and `|debit - credit| <= 0.005`. Re-validated
at post time.

**TWO separate posting paths — now UNIFIED.**
- `services/journalService.js` — single validator used by *all* writes. `createJournal(..., {status:'POSTED'})`
  creates validated posted entries; only journal UI creates `DRAFT` and posts via `POST /:id/post`.
- `services/accountingService.js` — automated postings (expenses, orders, purchases, payments)
  **delegate to journalService.createJournal** and never bypass validation. System accounts are resolved
  deterministically via `accountResolver.js` (mapped in `account_mappings` table) rather than name heuristics.
- `reverseJournal` marks the original `REVERSED` and does **not** create an offsetting POSTED reversal line.
  Reports exclude `REVERSED` entries, so reversing nets the effect to zero.

**Account immutability** (`routes/accounts.js`): once an account has posted journal usage,
its `code` and `type` cannot change and it cannot be deactivated — returns `409`. Accounts
with any usage are never hard-deleted; DELETE deactivates and returns `409`.

**Audit logging** is automatic: `server.js` registers `afterCreate`/`afterUpdate`/`afterDestroy`
hooks on Account, JournalEntry, Expense, Payment. Never bypass by writing raw SQL if you
want the Audit page to stay complete.

## Frontend gotchas — read before touching queries

**1. The axios client unwraps responses.** `frontend/src/api/client.js` has:
```js
client.interceptors.response.use(res => res.data);
```
So a query resolves to the **payload**, not the axios envelope.
- `useQuery({ queryFn: () => api.accounts.list() })` → read rows as `q.data`
- **Never** write `q.data.data`.

**2. But the API response shapes differ per endpoint.** This trips people up:
| Endpoint | Returns |
|---|---|
| `GET /accounts`, `/journal-entries`, `/audit` | **bare JSON array** |
| `GET /reports/*`, `/journal-entries/:id`, POST/PATCH bodies | **object** |

So `rows = q.data || []` for lists, `q.data.totals` for the account ledger.

**3. Cross-component query key collisions.** After the refactor, **include the params** in the query key
(e.g. `queryKey: ['accounts', params]`). The old code reused bare `['accounts']` across components with
different params; the new pages no longer do that.

**4. `JournalForm` field names are now prop-driven.** It takes `cashField` / `counterField`
(defaults `cash_id` / `revenue_id`) instead of hardcoding field names, because `Income`
uses `cash_id`/`revenue_id` while `Expenses` uses `expense_id`/`credit_id`. When adding a
new caller, pass the right field names or the Create button stays permanently disabled.

**5. `Transaction Record` page cache keys.** The per-account ledger query is
`['account-ledger', account.id]` and the tab balances come from
`['account-balances']` (`GET /reports/account-balances`). The `Journals` post mutation
invalidates `['account-ledger']` and `['account-balances']` (prefix match) plus
`['journals']`, `['accounts']`, `['income-dashboard']`, `['bs-dashboard']`.
Add new keys to that invalidation list when adding data that changes balances.

## Gotchas / known issues

- **`npm run lint` is broken** (pre-existing): `eslint-config-react-app/jest` → unknown env
  `jest/globals`. It fails at config-load time, before reading any source. Needs
  `eslint-plugin-jest` installed. Don't mistake this for your own breakage — use
  `npm run build` to verify.
- **`status.sh` reports "stale PID"** when services are down; that's normal, not corruption.
- **`backend/**/*.bak.<epoch>` files** exist — historical artifacts. Do not edit `.bak` files; current live code is under `src/`.
- **Empty dirs** previously noted (`components/`, `features/`, etc.) have been cleaned up; the new frontend structure is
  `pages/`, `components/`, `context/`, `api/`.
- **`prisma/schema.prisma` exists but the app does NOT use Prisma** — it's Sequelize (`sequelize.sync()` + idempotent migrations
  in `migrations.js`).
- **`frontend/dist` / `backend/dist`** are build output, gitignored.
- No `DELETE /journal-entries/:id` endpoint exists. To remove a test journal, destroy the
  model directly via `JournalEntry.findOne({where:{reference}}).destroy()`.

## Git state

Branch `main`, remote `origin/main`. Commits are few and coarse.

`README.md` shipped with **committed merge-conflict markers** (`<<<<<<< HEAD` /
`# HelloProject` / `>>>>>>> 9c85c6d`) — already cleaned up in the working tree.

There is no commit convention to match yet, and **changes are not auto-committed** — commit
only when explicitly asked.