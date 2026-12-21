# Tasks

## 1. Balance Domain & Manual Reconciliation

- [x] 1.1 Extend `AccountBalance` (`src/features/balance/domain/entities/account-balance.ts`) with `update()`, `applyTransaction()`, `revertTransaction()`, and `replaceTransaction()` and verify unit tests in `src/features/balance/tests/domain/account-balance.test.ts` pass.
- [x] 1.2 Implement `UpdateAccountBalanceUseCase` (`src/features/balance/application/use-cases/update-account-balance.use-case.ts`) and DTOs, wire into `src/infrastructure/container.ts`, and verify unit tests in `src/features/balance/tests/application/update-account-balance.use-case.test.ts` pass.
- [x] 1.3 Implement `balance.schema.ts`, `updateAccountBalanceAction`, and `EditBalanceDialog`, wire the Edit trigger into `BalanceSummaryCards` and `src/app/(dashboard)/page.tsx`, and verify `npm run lint` passes with zero boundary or TypeScript errors.

## 2. Transaction CRUD Domain, Repository & Use Cases

- [x] 2.1 Update `eslint.config.mjs` to allow `transactions` application to import `balance` domain, extend `TransactionRepository` (`DrizzleTransactionRepository` and `InMemoryTransactionRepository`) with `findById`, `save`, and `delete`, and verify `npm run lint` passes.
- [x] 2.2 Implement `CreateTransactionUseCase`, `UpdateTransactionUseCase`, and `DeleteTransactionUseCase` with atomic `UnitOfWork` balance synchronization, wire into `src/infrastructure/container.ts`, and verify unit tests in `src/features/transactions/tests/application/transaction-mutations.use-case.test.ts` cover income, expense, insufficient funds, edit deltas, delete reversion, and cross-user isolation.

## 3. Transaction CRUD Presentation & Pages

- [x] 3.1 Implement `transaction.schema.ts` and `transaction.actions.ts` (`createTransactionAction`, `updateTransactionAction`, `deleteTransactionAction`) with `INSUFFICIENT_FUNDS` mapping and route revalidation (`/`, `/transactions`, `/budgets`, `/recurring-bills`), and verify TypeScript compilation passes.
- [x] 3.2 Implement `TransactionFormDialog` (Expense/Income toggle, Name, currency-prefixed Amount, Category, Date, Recurring checkbox), `DeleteTransactionDialog`, and `AddTransactionButton` matching Figma tokens and responsive/keyboard accessibility rules, and verify `npm run lint` passes.
- [x] 3.3 Wire row-level Edit/Delete actions into `TransactionsTable` and `TransactionsLedgerView`, mount `AddTransactionButton` in `PageHeader` on `/` and `/transactions`, and verify `npm run build` succeeds.

## 4. Clean-Slate Onboarding & Account Data Reset

- [x] 4.1 Extend `UserSeederPort`, `DrizzleUserSeeder`, and `FakeUserSeeder` with `initializeEmptyAccount(userId, initialBalanceCents?, tx?)` and `resetAccountData(userId, tx?)`, and verify unit tests pass.
- [x] 4.2 Update `RegisterUserUseCase`, `auth.schema.ts`, `auth.actions.ts`, and `SignupForm` to default to a clean slate with optional starting balance and an opt-in "Start with sample data" checkbox, and verify `src/features/identity/tests/application/register-user.use-case.test.ts` passes for both clean-slate and sample-data flows.
- [x] 4.3 Implement `ResetAccountDataUseCase`, wire into `src/infrastructure/container.ts`, add `resetAccountDataAction` and a "Reset Financial Data" confirmation dialog in `/profile` (`ProfileView`, disabled for `demo@finance.app`), and verify unit tests in `src/features/identity/tests/application/reset-account-data.use-case.test.ts` pass.

## 5. End-to-End Verification

- [x] 5.1 Run full unit test suite (`npm test` excluding live-DB integration tests if Postgres is unavailable), `npm run lint`, and `npm run build`, confirming zero errors across all features and boundary rules.
