import { ValidationError } from "@/shared/domain";

export const ONBOARDING_STATUSES = ["pending", "completed", "skipped"] as const;
export type OnboardingStatus = (typeof ONBOARDING_STATUSES)[number];

const STATUS_SET: ReadonlySet<string> = new Set(ONBOARDING_STATUSES);

export interface EngagementPreferencesProps {
  readonly userId: string;
  readonly onboardingStatus: OnboardingStatus;
  readonly remindBillsDueSoon: boolean;
  readonly remindAddToPot: boolean;
  readonly remindUncategorizedTransactions: boolean;
  readonly notifyBudgetOverspending: boolean;
  readonly notifyUncategorizedTransactions: boolean;
  readonly notifyWeeklySpendingReport: boolean;
  readonly updatedAt: Date;
}

export interface UpdateEngagementTogglesInput {
  readonly remindBillsDueSoon: boolean;
  readonly remindAddToPot: boolean;
  readonly remindUncategorizedTransactions: boolean;
  readonly notifyBudgetOverspending: boolean;
  readonly notifyUncategorizedTransactions: boolean;
  readonly notifyWeeklySpendingReport: boolean;
}

export function assertValidOnboardingStatus(status: string): OnboardingStatus {
  if (!STATUS_SET.has(status)) {
    throw new ValidationError(
      `Invalid onboarding status: "${status}".`,
      { onboardingStatus: "Unsupported onboarding status." },
    );
  }
  return status as OnboardingStatus;
}

export class EngagementPreferences {
  readonly userId: string;
  private _onboardingStatus: OnboardingStatus;
  private _remindBillsDueSoon: boolean;
  private _remindAddToPot: boolean;
  private _remindUncategorizedTransactions: boolean;
  private _notifyBudgetOverspending: boolean;
  private _notifyUncategorizedTransactions: boolean;
  private _notifyWeeklySpendingReport: boolean;
  private _updatedAt: Date;

  private constructor(props: EngagementPreferencesProps) {
    const trimmedUserId = props.userId.trim();
    if (trimmedUserId.length === 0) {
      throw new ValidationError("userId is required.", {
        userId: "userId is required.",
      });
    }
    this.userId = trimmedUserId;
    this._onboardingStatus = assertValidOnboardingStatus(props.onboardingStatus);
    this._remindBillsDueSoon = Boolean(props.remindBillsDueSoon);
    this._remindAddToPot = Boolean(props.remindAddToPot);
    this._remindUncategorizedTransactions = Boolean(
      props.remindUncategorizedTransactions,
    );
    this._notifyBudgetOverspending = Boolean(props.notifyBudgetOverspending);
    this._notifyUncategorizedTransactions = Boolean(
      props.notifyUncategorizedTransactions,
    );
    this._notifyWeeklySpendingReport = Boolean(props.notifyWeeklySpendingReport);
    this._updatedAt = new Date(props.updatedAt.getTime());
  }

  static createDefault(userId: string, now: Date): EngagementPreferences {
    return new EngagementPreferences({
      userId,
      onboardingStatus: "pending",
      remindBillsDueSoon: true,
      remindAddToPot: true,
      remindUncategorizedTransactions: true,
      notifyBudgetOverspending: true,
      notifyUncategorizedTransactions: true,
      notifyWeeklySpendingReport: true,
      updatedAt: now,
    });
  }

  static reconstitute(
    props: EngagementPreferencesProps,
  ): EngagementPreferences {
    return new EngagementPreferences(props);
  }

  get onboardingStatus(): OnboardingStatus {
    return this._onboardingStatus;
  }

  get remindBillsDueSoon(): boolean {
    return this._remindBillsDueSoon;
  }

  get remindAddToPot(): boolean {
    return this._remindAddToPot;
  }

  get remindUncategorizedTransactions(): boolean {
    return this._remindUncategorizedTransactions;
  }

  get notifyBudgetOverspending(): boolean {
    return this._notifyBudgetOverspending;
  }

  get notifyUncategorizedTransactions(): boolean {
    return this._notifyUncategorizedTransactions;
  }

  get notifyWeeklySpendingReport(): boolean {
    return this._notifyWeeklySpendingReport;
  }

  get updatedAt(): Date {
    return new Date(this._updatedAt.getTime());
  }

  setOnboardingStatus(status: OnboardingStatus, now: Date): void {
    this._onboardingStatus = assertValidOnboardingStatus(status);
    this._updatedAt = new Date(now.getTime());
  }

  updateToggles(toggles: UpdateEngagementTogglesInput, now: Date): void {
    this._remindBillsDueSoon = Boolean(toggles.remindBillsDueSoon);
    this._remindAddToPot = Boolean(toggles.remindAddToPot);
    this._remindUncategorizedTransactions = Boolean(
      toggles.remindUncategorizedTransactions,
    );
    this._notifyBudgetOverspending = Boolean(toggles.notifyBudgetOverspending);
    this._notifyUncategorizedTransactions = Boolean(
      toggles.notifyUncategorizedTransactions,
    );
    this._notifyWeeklySpendingReport = Boolean(
      toggles.notifyWeeklySpendingReport,
    );
    this._updatedAt = new Date(now.getTime());
  }
}
