import { toNextJsHandler } from "better-auth/next-js";
import type { Clock, UnitOfWork, UserSeederPort } from "@/shared/application/ports";
import { getDb, type Database } from "@/infrastructure/db/client";
import { SystemClock } from "@/infrastructure/db/system-clock";
import { DrizzleUnitOfWork } from "@/infrastructure/db/unit-of-work";
import { DrizzleUserSeeder } from "@/infrastructure/seed/user-seeder";
import {
  GetAccountBalanceUseCase,
  UpdateAccountBalanceUseCase,
} from "@/features/balance/application";
import type { AccountBalanceRepository } from "@/features/balance/domain";
import { DrizzleAccountBalanceRepository } from "@/features/balance/infrastructure";
import {
  CreateTransactionUseCase,
  DeleteTransactionUseCase,
  ImportTransactionsUseCase,
  ListTransactionsUseCase,
  ParsePdfStatementUseCase,
  UpdateTransactionUseCase,
  type PdfTextExtractorPort,
} from "@/features/transactions/application";
import type { TransactionRepository } from "@/features/transactions/domain";
import {
  DrizzleTransactionRepository,
  UnpdfTextExtractor,
} from "@/features/transactions/infrastructure";
import { ListRecurringBillsUseCase } from "@/features/recurring-bills/application";
import {
  CreatePotUseCase,
  DeletePotUseCase,
  DepositToPotUseCase,
  ListPotsUseCase,
  TransferBetweenPotsUseCase,
  UpdatePotUseCase,
  WithdrawFromPotUseCase,
} from "@/features/pots/application";
import type { PotRepository } from "@/features/pots/domain";
import { DrizzlePotRepository } from "@/features/pots/infrastructure";
import {
  CreateBudgetUseCase,
  DeleteBudgetUseCase,
  GetBudgetsSummaryUseCase,
  UpdateBudgetUseCase,
} from "@/features/budgets/application";
import type { BudgetRepository } from "@/features/budgets/domain";
import { DrizzleBudgetRepository } from "@/features/budgets/infrastructure";
import { GetDashboardOverviewUseCase } from "@/features/overview/application";
import {
  GetEngagementSummaryUseCase,
  UpdateEngagementPreferencesUseCase,
  UpdateOnboardingStatusUseCase,
} from "@/features/engagement/application";
import type { EngagementPreferencesRepository } from "@/features/engagement/domain";
import { DrizzleEngagementPreferencesRepository } from "@/features/engagement/infrastructure";
import {
  ChangePasswordUseCase,
  DeleteAccountUseCase,
  GetUserProfileUseCase,
  LoginDemoUseCase,
  LoginUserUseCase,
  LogoutUserUseCase,
  RegisterUserUseCase,
  ResetAccountDataUseCase,
  UpdateCurrencyPreferenceUseCase,
  UpdateFinancialMonthStartDayUseCase,
  UpdateProfileUseCase,
  type AuthServicePort,
  type SessionServicePort,
} from "@/features/identity/application";
import type { UserRepository } from "@/features/identity/domain";
import {
  BetterAuthAdapter,
  DrizzleUserRepository,
  createBetterAuth,
  isGoogleAuthConfigured,
  type BetterAuthInstance,
} from "@/features/identity/infrastructure";

export interface AuthRouteHandlers {
  readonly GET: (request: Request) => Promise<Response>;
  readonly POST: (request: Request) => Promise<Response>;
}

export interface AppContainer {
  readonly db: Database;
  readonly unitOfWork: UnitOfWork;
  readonly clock: Clock;
  readonly userSeeder: UserSeederPort;
  readonly accountBalanceRepository: AccountBalanceRepository;
  readonly getAccountBalanceUseCase: GetAccountBalanceUseCase;
  readonly updateAccountBalanceUseCase: UpdateAccountBalanceUseCase;
  readonly transactionRepository: TransactionRepository;
  readonly listTransactionsUseCase: ListTransactionsUseCase;
  readonly createTransactionUseCase: CreateTransactionUseCase;
  readonly updateTransactionUseCase: UpdateTransactionUseCase;
  readonly deleteTransactionUseCase: DeleteTransactionUseCase;
  readonly pdfTextExtractor: PdfTextExtractorPort;
  readonly parsePdfStatementUseCase: ParsePdfStatementUseCase;
  readonly importTransactionsUseCase: ImportTransactionsUseCase;
  readonly listRecurringBillsUseCase: ListRecurringBillsUseCase;
  readonly potRepository: PotRepository;
  readonly listPotsUseCase: ListPotsUseCase;
  readonly createPotUseCase: CreatePotUseCase;
  readonly updatePotUseCase: UpdatePotUseCase;
  readonly deletePotUseCase: DeletePotUseCase;
  readonly depositToPotUseCase: DepositToPotUseCase;
  readonly withdrawFromPotUseCase: WithdrawFromPotUseCase;
  readonly transferBetweenPotsUseCase: TransferBetweenPotsUseCase;
  readonly budgetRepository: BudgetRepository;
  readonly createBudgetUseCase: CreateBudgetUseCase;
  readonly updateBudgetUseCase: UpdateBudgetUseCase;
  readonly deleteBudgetUseCase: DeleteBudgetUseCase;
  readonly getBudgetsSummaryUseCase: GetBudgetsSummaryUseCase;
  readonly getDashboardOverviewUseCase: GetDashboardOverviewUseCase;
  readonly engagementPreferencesRepository: EngagementPreferencesRepository;
  readonly getEngagementSummaryUseCase: GetEngagementSummaryUseCase;
  readonly updateEngagementPreferencesUseCase: UpdateEngagementPreferencesUseCase;
  readonly updateOnboardingStatusUseCase: UpdateOnboardingStatusUseCase;
  readonly auth: BetterAuthInstance;
  readonly isGoogleAuthEnabled: boolean;
  readonly authRouteHandlers: AuthRouteHandlers;
  readonly userRepository: UserRepository;
  readonly authService: AuthServicePort;
  readonly sessionService: SessionServicePort;
  readonly registerUserUseCase: RegisterUserUseCase;
  readonly loginUserUseCase: LoginUserUseCase;
  readonly loginDemoUseCase: LoginDemoUseCase;
  readonly logoutUserUseCase: LogoutUserUseCase;
  readonly updateCurrencyPreferenceUseCase: UpdateCurrencyPreferenceUseCase;
  readonly updateFinancialMonthStartDayUseCase: UpdateFinancialMonthStartDayUseCase;
  readonly getUserProfileUseCase: GetUserProfileUseCase;
  readonly updateProfileUseCase: UpdateProfileUseCase;
  readonly changePasswordUseCase: ChangePasswordUseCase;
  readonly deleteAccountUseCase: DeleteAccountUseCase;
  readonly resetAccountDataUseCase: ResetAccountDataUseCase;
}

export interface CreateContainerOverrides {
  readonly db?: Database;
  readonly unitOfWork?: UnitOfWork;
  readonly clock?: Clock;
  readonly userSeeder?: UserSeederPort;
  readonly accountBalanceRepository?: AccountBalanceRepository;
  readonly getAccountBalanceUseCase?: GetAccountBalanceUseCase;
  readonly transactionRepository?: TransactionRepository;
  readonly listTransactionsUseCase?: ListTransactionsUseCase;
  readonly listRecurringBillsUseCase?: ListRecurringBillsUseCase;
  readonly potRepository?: PotRepository;
  readonly budgetRepository?: BudgetRepository;
  readonly engagementPreferencesRepository?: EngagementPreferencesRepository;
  readonly auth?: BetterAuthInstance;
  readonly userRepository?: UserRepository;
  readonly authService?: AuthServicePort;
  readonly sessionService?: SessionServicePort;
}

const DEFAULT_DEMO_ACCOUNT = {
  name: "Demo User",
  email: "demo@finance.app",
  password: process.env.DEMO_USER_PASSWORD ?? "DemoFinance2024!",
} as const;

export function createContainer(
  overrides: CreateContainerOverrides = {},
): AppContainer {
  const db = overrides.db ?? getDb();
  const unitOfWork = overrides.unitOfWork ?? new DrizzleUnitOfWork(db);
  const clock = overrides.clock ?? new SystemClock();
  const userSeeder =
    overrides.userSeeder ?? new DrizzleUserSeeder(db, unitOfWork, clock);

  const accountBalanceRepository =
    overrides.accountBalanceRepository ??
    new DrizzleAccountBalanceRepository(db);
  const getAccountBalanceUseCase =
    overrides.getAccountBalanceUseCase ??
    new GetAccountBalanceUseCase(accountBalanceRepository);
  const updateAccountBalanceUseCase = new UpdateAccountBalanceUseCase(
    accountBalanceRepository,
    clock,
  );

  const transactionRepository =
    overrides.transactionRepository ?? new DrizzleTransactionRepository(db);
  const listTransactionsUseCase =
    overrides.listTransactionsUseCase ??
    new ListTransactionsUseCase(transactionRepository, clock);
  const createTransactionUseCase = new CreateTransactionUseCase(
    transactionRepository,
    accountBalanceRepository,
    unitOfWork,
    clock,
  );
  const updateTransactionUseCase = new UpdateTransactionUseCase(
    transactionRepository,
    accountBalanceRepository,
    unitOfWork,
    clock,
  );
  const deleteTransactionUseCase = new DeleteTransactionUseCase(
    transactionRepository,
    accountBalanceRepository,
    unitOfWork,
    clock,
  );
  const pdfTextExtractor = new UnpdfTextExtractor();
  const parsePdfStatementUseCase = new ParsePdfStatementUseCase(
    pdfTextExtractor,
    clock,
  );
  const potRepository =
    overrides.potRepository ?? new DrizzlePotRepository(db);
  const importTransactionsUseCase = new ImportTransactionsUseCase(
    transactionRepository,
    accountBalanceRepository,
    unitOfWork,
    clock,
    potRepository,
  );
  const listRecurringBillsUseCase =
    overrides.listRecurringBillsUseCase ??
    new ListRecurringBillsUseCase(transactionRepository, clock);

  const listPotsUseCase = new ListPotsUseCase(potRepository);
  const createPotUseCase = new CreatePotUseCase(potRepository, clock);
  const updatePotUseCase = new UpdatePotUseCase(potRepository, clock);
  const deletePotUseCase = new DeletePotUseCase(
    potRepository,
    accountBalanceRepository,
    unitOfWork,
    clock,
  );
  const depositToPotUseCase = new DepositToPotUseCase(
    potRepository,
    accountBalanceRepository,
    unitOfWork,
    clock,
    transactionRepository,
  );
  const withdrawFromPotUseCase = new WithdrawFromPotUseCase(
    potRepository,
    accountBalanceRepository,
    unitOfWork,
    clock,
    transactionRepository,
  );
  const transferBetweenPotsUseCase = new TransferBetweenPotsUseCase(
    potRepository,
    transactionRepository,
    unitOfWork,
    clock,
  );

  const budgetRepository =
    overrides.budgetRepository ?? new DrizzleBudgetRepository(db);
  const createBudgetUseCase = new CreateBudgetUseCase(budgetRepository, clock);
  const updateBudgetUseCase = new UpdateBudgetUseCase(budgetRepository, clock);
  const deleteBudgetUseCase = new DeleteBudgetUseCase(budgetRepository);
  const getBudgetsSummaryUseCase = new GetBudgetsSummaryUseCase(
    budgetRepository,
    transactionRepository,
    clock,
  );
  const getDashboardOverviewUseCase = new GetDashboardOverviewUseCase(
    getAccountBalanceUseCase,
    listPotsUseCase,
    listTransactionsUseCase,
    getBudgetsSummaryUseCase,
    listRecurringBillsUseCase,
    transactionRepository,
  );

  const engagementPreferencesRepository =
    overrides.engagementPreferencesRepository ??
    new DrizzleEngagementPreferencesRepository(db);
  const getEngagementSummaryUseCase = new GetEngagementSummaryUseCase(
    engagementPreferencesRepository,
    transactionRepository,
    budgetRepository,
    potRepository,
    clock,
  );
  const updateEngagementPreferencesUseCase =
    new UpdateEngagementPreferencesUseCase(
      engagementPreferencesRepository,
      clock,
    );
  const updateOnboardingStatusUseCase = new UpdateOnboardingStatusUseCase(
    engagementPreferencesRepository,
    clock,
  );

  const isGoogleAuthEnabled = isGoogleAuthConfigured();
  const auth =
    overrides.auth ??
    createBetterAuth(db, {
      onOAuthAccountCreated: async (userId) => {
        await userSeeder.initializeEmptyAccount(userId, 0);
      },
    });
  const authRouteHandlers = toNextJsHandler(auth);
  const betterAuthAdapter = new BetterAuthAdapter(auth);

  const userRepository =
    overrides.userRepository ?? new DrizzleUserRepository(db);
  const authService = overrides.authService ?? betterAuthAdapter;
  const sessionService = overrides.sessionService ?? betterAuthAdapter;

  const registerUserUseCase = new RegisterUserUseCase(
    userRepository,
    authService,
    userSeeder,
    unitOfWork,
  );
  const loginUserUseCase = new LoginUserUseCase(authService);
  const loginDemoUseCase = new LoginDemoUseCase(
    userRepository,
    authService,
    userSeeder,
    unitOfWork,
    DEFAULT_DEMO_ACCOUNT,
  );
  const logoutUserUseCase = new LogoutUserUseCase(authService);
  const updateCurrencyPreferenceUseCase = new UpdateCurrencyPreferenceUseCase(
    userRepository,
    clock,
  );
  const updateFinancialMonthStartDayUseCase =
    new UpdateFinancialMonthStartDayUseCase(
      userRepository,
      clock,
      DEFAULT_DEMO_ACCOUNT.email,
    );
  const getUserProfileUseCase = new GetUserProfileUseCase(
    userRepository,
    DEFAULT_DEMO_ACCOUNT.email,
  );
  const updateProfileUseCase = new UpdateProfileUseCase(
    userRepository,
    clock,
    DEFAULT_DEMO_ACCOUNT.email,
  );
  const changePasswordUseCase = new ChangePasswordUseCase(
    userRepository,
    authService,
    DEFAULT_DEMO_ACCOUNT.email,
  );
  const deleteAccountUseCase = new DeleteAccountUseCase(
    userRepository,
    authService,
    DEFAULT_DEMO_ACCOUNT.email,
  );
  const resetAccountDataUseCase = new ResetAccountDataUseCase(
    userRepository,
    userSeeder,
    unitOfWork,
    DEFAULT_DEMO_ACCOUNT.email,
  );

  return {
    db,
    unitOfWork,
    clock,
    userSeeder,
    accountBalanceRepository,
    getAccountBalanceUseCase,
    updateAccountBalanceUseCase,
    transactionRepository,
    listTransactionsUseCase,
    createTransactionUseCase,
    updateTransactionUseCase,
    deleteTransactionUseCase,
    pdfTextExtractor,
    parsePdfStatementUseCase,
    importTransactionsUseCase,
    listRecurringBillsUseCase,
    potRepository,
    listPotsUseCase,
    createPotUseCase,
    updatePotUseCase,
    deletePotUseCase,
    depositToPotUseCase,
    withdrawFromPotUseCase,
    transferBetweenPotsUseCase,
    budgetRepository,
    createBudgetUseCase,
    updateBudgetUseCase,
    deleteBudgetUseCase,
    getBudgetsSummaryUseCase,
    getDashboardOverviewUseCase,
    engagementPreferencesRepository,
    getEngagementSummaryUseCase,
    updateEngagementPreferencesUseCase,
    updateOnboardingStatusUseCase,
    auth,
    isGoogleAuthEnabled,
    authRouteHandlers,
    userRepository,
    authService,
    sessionService,
    registerUserUseCase,
    loginUserUseCase,
    loginDemoUseCase,
    logoutUserUseCase,
    updateCurrencyPreferenceUseCase,
    updateFinancialMonthStartDayUseCase,
    getUserProfileUseCase,
    updateProfileUseCase,
    changePasswordUseCase,
    deleteAccountUseCase,
    resetAccountDataUseCase,
  };
}

let cachedContainer: AppContainer | null = null;

export function getContainer(): AppContainer {
  if (!cachedContainer) {
    cachedContainer = createContainer();
  }
  return cachedContainer;
}
