"use server";

import { revalidatePath } from "next/cache";
import { ValidationError } from "@/shared/domain";
import { getContainer } from "@/infrastructure/container";
import {
  updateEngagementPreferencesSchema,
  updateOnboardingStatusSchema,
  type UpdateEngagementPreferencesFormValues,
  type UpdateOnboardingStatusFormValues,
} from "../schemas/engagement.schema";

export interface EngagementActionResult {
  readonly ok: boolean;
  readonly error?: string;
}

export async function updateEngagementPreferencesAction(
  values: UpdateEngagementPreferencesFormValues,
): Promise<EngagementActionResult> {
  const parsed = updateEngagementPreferencesSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid notification preferences.",
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.updateEngagementPreferencesUseCase.execute({
      userId: session.userId,
      ...parsed.data,
    });
    revalidatePath("/");
    revalidatePath("/profile");
    return { ok: true };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: "Could not save preferences. Please try again." };
  }
}

export async function updateOnboardingStatusAction(
  values: UpdateOnboardingStatusFormValues,
): Promise<EngagementActionResult> {
  const parsed = updateOnboardingStatusSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: "Invalid onboarding status." };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.updateOnboardingStatusUseCase.execute({
      userId: session.userId,
      status: parsed.data.status,
    });
    revalidatePath("/");
    revalidatePath("/profile");
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Could not update onboarding guide state. Please try again.",
    };
  }
}
