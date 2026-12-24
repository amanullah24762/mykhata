# MyKhata

MyKhata is a personal finance and expense manager for PKR users in Asia/Karachi. Phase 1 establishes the responsive product shell, dashboard empty states, theme support, route structure, and Supabase client foundation.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Supabase credentials are optional for the Phase 1 UI. See `docs/DEVELOPMENT.md` for checks and conventions.

## Authentication setup

For Phases 2–3, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, apply both migrations in `supabase/migrations/` in filename order, and enable Supabase Email auth. Configure your local site URL and `/reset-password` redirect URL in Supabase Auth settings. Phase 3 settings default to PKR, Asia/Karachi, financial month day 1, DD/MM/YYYY, and en-PK number formatting. Never add a service-role key to `.env.local` or browser code.

Phase 4 adds received-income tracking. Apply `202612210003_income_transactions.sql` after the prior migrations. Income records are user-owned, soft-archived, and use a partial unique index to prevent duplicate active salary entries for the same salary period.

Phase 5 adds expense tracking. Apply `202612220001_expenses.sql` after the previous migrations. It creates user-owned categories and expenses, seeds default categories for new users, enforces category ownership with a composite foreign key, and enables RLS on both tables.

Expense history supports combined merchant/description search, category/payment/date filters, clear filters, date/amount sorting, daily/monthly/yearly totals, receipt URL links, and safe category archiving. Run `npm test` for the local unit suite.

Phase 6 adds personal accounts and transfers. Apply `202612230001_accounts.sql` after the prior migrations. Account balances are ledger-derived and transfers are atomic PostgreSQL RPC operations; transfers never count as income or expenses.

Migration `202612230006_financial_operation_idempotency.sql` adds request-key idempotency for linked edits and atomic linked archive RPCs. Edit forms create one UUID per logical edit and reuse it on retry; a successful save clears it. Live Supabase integration tests require a configured test project.

The dashboard uses the consolidated `active_account_balances` RPC for active account balances and recent ledger activity. Archived accounts are excluded, and transfer debit/credit rows are displayed as one logical transfer rather than income or expense. Migration `202612230007_phase6_integrity_fixes.sql` also restricts balance RPCs to the authenticated user and makes linked archive RPCs update the source record and reversal atomically.

Phase 7 adds monthly overall and category budgets through `202612240001_budgets.sql`. Budget progress is calculated from active expense transactions for the selected month; thresholds are informational and never block expenses.
### Savings (Phase 8)

Savings goals, contributions and allocation rules are stored per authenticated user. Contributions are separate from income, expenses and transfers; archived contributions are excluded from totals. Automatic allocation rules support fixed monthly amounts and salary percentages and are persisted for future allocation processing.
### Analytics (Phase 9)

The dashboard now includes authenticated income/expense trends, financial overview totals, and top expense categories with responsive Recharts visualizations and period filters.
Phase 9 analytics include income/expense trends, category and payment-method breakdowns, income sources, account balances, budget utilization, savings progress, and date-range filtering.
Dashboard analytics now include daily spending, monthly trends, category percentages, salary-versus-other income trends, and custom date ranges.
Phase 9 now includes account activity and transfer trends, budget utilization/overspending trends, and fixed-versus-salary-percentage savings allocation trends.
Phase 9 also provides period insight cards with total income, expenses, net cash flow, savings rate, averages, transaction counts and equivalent previous-period comparisons. Custom date ranges validate start/end ordering.
The Phase 9 dashboard overview now includes savings contributions, active account balance and budget remaining alongside period comparisons and existing trend analytics.
## Phases 9–14 modules

The project now includes dashboard analytics, recurring transaction scheduling foundations, a financial calendar activity view, authenticated reports with CSV export, debt tracking foundations, and a user-scoped JSON backup export. Recurring execution, restore workflows and external notifications require production scheduling/storage configuration before use.
Recurring execution uses the authenticated `/api/cron/recurring` endpoint and requires `CRON_SECRET` to be configured in Vercel. Debt repayments preserve history and reject overpayment in the server action.
Backup now includes a client-side file preview workflow with server-side schema validation, metadata and record-count inspection. Restore remains intentionally guarded until a full staged transactional import is available.
# Current implementation notes

Debt management now includes authenticated edit and archive controls, repayment method/account/date filters, paginated repayment history, and preserved reversed repayment records. Recurring schedules, calendar, reporting exports, and backup restore remain subject to the limitations documented in the development notes.
