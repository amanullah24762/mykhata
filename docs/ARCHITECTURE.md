# Architecture

Next.js App Router with strict TypeScript provides server-rendered route structure and client-only interaction where needed. Tailwind is the styling layer; reusable primitives live in `components/`. `@supabase/ssr` clients are isolated in `lib/supabase/client.ts` and `server.ts`, using only public environment variables. Service-role credentials must never enter browser code.

Authentication now uses Supabase Auth with SSR cookies refreshed by `middleware.ts`. Protected routes call `getUser()` server-side. The `profiles` table is protected with ownership-based RLS and is created by a database trigger. No service-role key is used.

Phase 3 adds `user_settings`, also protected by `auth.uid() = user_id`. Profile and settings writes use server actions that validate with Zod and derive ownership from the verified server session. Salary and budget values are preferences only and do not create financial records or calculations.

Phase 4 adds `income_transactions`, with server-side repository queries, validated server actions, ownership RLS, soft archiving, and a partial unique active salary-period index. Income amounts are PostgreSQL `NUMERIC(14,2)` and reports use `received_date`; no service-role key or account module is used.

Phase 5 adds `expense_categories` and `expense_transactions`. A composite `(user_id, category_id)` foreign key prevents cross-user category references. Categories are seeded by an auth trigger, active names are unique per user, and expense writes use authenticated server actions with Zod validation and soft archiving.

Phase 5 completion adds client-side combined filtering over the server-fetched active result set, deterministic date/amount sorting, decimal-safe integer-cent totals, daily/monthly/yearly summaries, receipt URL links, and safe category archiving that refuses categories with history. Unit tests are dependency-free; live RLS remains an integration concern requiring Supabase.

Phase 6 adds `financial_accounts` and `account_transactions`. Balances are derived from opening balance plus a signed ledger, never independently edited. Transfers are created by the `create_transfer` security-definer PostgreSQL function, which validates authenticated ownership, active accounts, different endpoints, and sufficient balance before inserting both sides atomically.

Account-link columns are nullable on income and expense records for backward compatibility. Existing records remain unlinked. The account-link integration migration enforces same-user foreign keys; full create/edit/archive ledger synchronization remains a follow-up within Phase 6.

`202612230003_account_linked_operations.sql` adds source references and atomic create RPCs. Existing edit/archive actions remain compatible; linked edit/reversal operations should use append-only reversal entries in a subsequent database migration before enabling those controls in production.

`202612230006_financial_operation_idempotency.sql` adds `financial_operation_keys`, versioned edit RPCs, and atomic archive RPCs. Operation IDs are unique per authenticated user and operation; retries for the same transaction return without adding ledger entries. Linked archives reverse and archive in one PostgreSQL transaction. The browser form retains the UUID during a retry and clears it after success.

The dashboard reads all active balances through one ownership-scoped `active_account_balances` RPC, avoiding per-account balance calls. `account_balance` now rejects a supplied user ID that does not match `auth.uid()`. Transfer rows are grouped by `transfer_id` before presentation so a transfer is not double-counted. Linked archive RPCs reverse and archive in the same transaction. Historical running balances in paginated account history remain intentionally omitted.

Phase 7 introduces `monthly_budgets` and `category_budgets`, both user-owned with RLS and NUMERIC amounts. Spending is derived from active expense transactions rather than stored counters. Category ownership is enforced by a composite foreign key, and duplicate user/month/category budgets are rejected by database constraints.
## Savings

Phase 8 adds `savings_goals`, `savings_contributions`, and `savings_allocations`, all protected by user-scoped RLS. Savings contributions are not expenses or income and do not alter account ledgers. The `/savings` route calculates progress from active contributions and safely retains archived goals and reversed contribution history. Allocation rules are stored with fixed or salary-percentage modes; salary-period execution remains a future integration point.
## Analytics

Dashboard analytics are read-only server queries over active income and expense records. A reusable client chart provides period selection for monthly income-versus-expense trends; transfer and savings records are not treated as expenses. Archived records are excluded.
## Phase 9 analytics

Analytics use batched authenticated reads for active income, expenses, accounts, budgets and savings. Savings contributions remain separate from expenses, transfers are not included in expense totals, and archived records are excluded. Recharts renders responsive trend data in the dashboard.
Analytics detail views apply period filtering in a reusable client component over authenticated server-loaded records. Daily, monthly, category and salary/other-income views exclude archived financial records and keep savings separate from expenses.
Account, budget and savings analytics are rendered by `DashboardPhase9FinancialDetails` from authenticated, user-scoped records. Transfers are reported separately, budget overspending is derived from budget and active expense records, and savings allocations remain outside expense totals.
The analytics summary layer (`DashboardAnalyticsSummary`) calculates presentation-only period metrics from the same authenticated transaction dataset as the charts. It supports preset, all-history and custom ranges, validates custom dates, and compares against an equivalent preceding period. Savings contributions remain separate from expense records.
Financial overview cards consume the existing account balance RPC, active budget records, savings contributions and archived-filtered income/expense records. Comparison calculations remain presentation-level and use equivalent preceding periods.
## Phases 10–14

Recurring schedules and executions use dedicated RLS-protected tables. Calendar and reports read authenticated income, expense, savings and recurring data without creating duplicate financial records. Debts and repayments are separate from ordinary income/expense analytics. Backup export is generated server-side from user-owned tables and excludes credentials; restore and scheduled execution require additional controlled production workflows.
Recurring execution is protected by `CRON_SECRET`, uses a database idempotency key on `(recurring_id, execution_date)`, and advances schedules in PostgreSQL. Debt repayments are owner-scoped, soft-reversible records with outstanding-balance validation.
Backup preview uses a client file reader only to submit parsed JSON to authenticated server actions. The server validates version and structure; preview never writes data. Restore currently rejects mutation requests pending a complete staged import implementation.
# Debt UI behavior

Debt edits and archives use authenticated server actions scoped by `user_id`. Repayment history is read-only with respect to financial records: reversal is performed through the protected reversal RPC and the original row remains visible with a reversed status. Client-side history filters are presentation filters over the ownership-scoped query; financial totals exclude reversed repayments.
