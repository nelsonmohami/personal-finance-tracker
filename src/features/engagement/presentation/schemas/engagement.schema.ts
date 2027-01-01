import { z } from "zod";
import { ONBOARDING_STATUSES } from "@/features/engagement/domain";

export const updateEngagementPreferencesSchema = z.object({
  remindBillsDueSoon: z.boolean(),
  remindAddToPot: z.boolean(),
  remindUncategorizedTransactions: z.boolean(),
  notifyBudgetOverspending: z.boolean(),
  notifyUncategorizedTransactions: z.boolean(),
  notifyWeeklySpendingReport: z.boolean(),
});

export const updateOnboardingStatusSchema = z.object({
  status: z.enum(ONBOARDING_STATUSES),
});

export type UpdateEngagementPreferencesFormValues = z.infer<
  typeof updateEngagementPreferencesSchema
>;
export type UpdateOnboardingStatusFormValues = z.infer<
  typeof updateOnboardingStatusSchema
>;
