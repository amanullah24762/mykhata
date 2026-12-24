# Development

Requirements: Node 20+, npm or pnpm. Copy `.env.example` to `.env.local`, add the Supabase URL and publishable key, then apply migrations in order through `202612230006_financial_operation_idempotency.sql`. Phase 6 uses a signed account ledger, atomic transfer/create/edit/archive functions, and request-key idempotency. Run `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. Unit tests do not require Supabase; RLS/live RPC behavior requires a configured test project.

Account history uses server-side date/type filters, exact counts, and 20-row pagination. The dashboard uses the consolidated active-balance RPC. Unit tests cover filtering, pagination, decimal-safe active-account totals, and transfer grouping. Live ownership/RLS/RPC verification requires a disposable configured Supabase test database; see `tests/integration/README.md`. It is not implied by the local unit suite.

Apply `202612240001_budgets.sql` after the Phase 6 migrations. Run `npm test` for budget threshold, monthly/category calculation and empty-state unit coverage. Budget RLS and duplicate-constraint behavior require a configured Supabase integration database.
## Savings development

Apply `202612250001_savings.sql` after the existing migrations. Use `/savings` to manage goals, contributions and allocation rules. Keep all monetary values as PostgreSQL `NUMERIC`; never treat savings allocations as expenses or income. Supabase credentials are required to exercise the live savings data path.
## Analytics development

Analytics components live in `components/dashboard-analytics.tsx` and `components/dashboard-analytics-chart.tsx`. Keep queries ownership-scoped, exclude archived records, and preserve the distinction between expenses, transfers and savings contributions.
Analytics support this month, last month, last 3 months, last 6 months and this year views. Keep analytics queries ownership-scoped and preserve the separation between expenses, transfers and savings contributions.
The dashboard analytics period selector supports this month, last month, last 3 months, last 6 months, this year and custom start/end dates. Analytics detail charts are implemented in `components/dashboard-analytics-details.tsx`.
The Phase 9 financial detail charts reuse the selected historical dataset and provide empty states for missing account, transfer, budget and savings history. Keep transfer and savings calculations separate from income/expense analytics.
Use the dashboard Financial insights period control for preset, all-history or custom ranges. Previous-period comparisons use the same duration immediately preceding the selected period; empty and invalid ranges render explicit states.
When extending analytics, pass authoritative account balances and period-scoped financial records into reusable dashboard components. Do not treat savings contributions or transfers as expenses.
## Recurring, reports, debts and backup

Apply `202612260001_phase10_14_foundation.sql` after the existing migrations. The recurring page stores schedules but requires an authenticated cron/worker to execute them idempotently. Reports provides a basic authenticated CSV export, calendar shows recent/upcoming activity, debts tracks obligations and repayments, and `/backup` exports a versioned JSON data snapshot. Configure Supabase environment variables and review RLS before production deployment.
For production recurring execution, configure `CRON_SECRET` and deploy `vercel.json`; the cron endpoint must not be exposed without authorization. Debt repayment actions validate ownership and outstanding balance before insertion.
Use `/backup` to download a JSON snapshot and preview its version, timestamp and record counts. Do not treat preview as restore: the current restore action intentionally performs no writes until conflict-safe staged import is implemented.
# Recent completion sprint

- Debt UI supports ownership-scoped edit/archive actions.
- Repayment history preserves reversed records and supports date, method, account and page navigation filters.
- Debt repayment totals exclude reversed repayments.
- No automated checks were run during this coding-only sprint by request.
