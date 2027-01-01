"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { NotFoundError, ValidationError } from "@/shared/domain";
import { getContainer } from "@/infrastructure/container";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateCurrencySchema,
  updateFinancialMonthStartDaySchema,
  updateProfileSchema,
  type ChangePasswordFormValues,
  type DeleteAccountFormValues,
  type UpdateCurrencyFormValues,
  type UpdateFinancialMonthStartDayFormValues,
  type UpdateProfileFormValues,
} from "../schemas/profile.schema";

export interface ProfileActionResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

function mapProfileError(error: unknown): ProfileActionResult {
  if (error instanceof ValidationError) {
    return {
      ok: false,
      error: error.message,
      fieldErrors: error.fieldErrors,
    };
  }

  if (error instanceof NotFoundError) {
    return {
      ok: false,
      error: "Account could not be found.",
    };
  }

  return {
    ok: false,
    error: "Something went wrong. Please try again.",
  };
}

function extractZodErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export async function updateProfileAction(
  values: UpdateProfileFormValues,
): Promise<ProfileActionResult> {
  const parsed = updateProfileSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: extractZodErrors(parsed.error.issues),
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.updateProfileUseCase.execute({
      userId: session.userId,
      name: parsed.data.name,
      image: parsed.data.image && parsed.data.image.length > 0 ? parsed.data.image : null,
    });
    revalidatePath("/", "layout");
    revalidatePath("/profile");
    return { ok: true };
  } catch (error) {
    return mapProfileError(error);
  }
}

export async function updateCurrencyAction(
  values: UpdateCurrencyFormValues,
): Promise<ProfileActionResult> {
  const parsed = updateCurrencySchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: extractZodErrors(parsed.error.issues),
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.updateCurrencyPreferenceUseCase.execute({
      userId: session.userId,
      currency: parsed.data.currency,
    });
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/transactions");
    revalidatePath("/budgets");
    revalidatePath("/pots");
    revalidatePath("/recurring-bills");
    revalidatePath("/profile");
    return { ok: true };
  } catch (error) {
    return mapProfileError(error);
  }
}

export async function updateFinancialMonthStartDayAction(
  values: UpdateFinancialMonthStartDayFormValues,
): Promise<ProfileActionResult> {
  const parsed = updateFinancialMonthStartDaySchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: extractZodErrors(parsed.error.issues),
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.updateFinancialMonthStartDayUseCase.execute({
      userId: session.userId,
      financialMonthStartDay: parsed.data.financialMonthStartDay,
    });
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/transactions");
    revalidatePath("/budgets");
    revalidatePath("/recurring-bills");
    revalidatePath("/profile");
    return { ok: true };
  } catch (error) {
    return mapProfileError(error);
  }
}

export async function changePasswordAction(
  values: ChangePasswordFormValues,
): Promise<ProfileActionResult> {
  const parsed = changePasswordSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: extractZodErrors(parsed.error.issues),
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.changePasswordUseCase.execute({
      userId: session.userId,
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
      confirmPassword: parsed.data.confirmPassword,
      revokeOtherSessions: true,
    });
    return { ok: true };
  } catch (error) {
    return mapProfileError(error);
  }
}

export async function deleteAccountAction(
  values: DeleteAccountFormValues,
): Promise<ProfileActionResult> {
  const parsed = deleteAccountSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: extractZodErrors(parsed.error.issues),
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.deleteAccountUseCase.execute({
      userId: session.userId,
      confirmationEmail: parsed.data.confirmationEmail,
    });
  } catch (error) {
    return mapProfileError(error);
  }

  redirect("/login");
}

export async function resetAccountDataAction(): Promise<ProfileActionResult> {
  const container = getContainer();
  const session = await container.sessionService.requireSession();

  try {
    await container.resetAccountDataUseCase.execute({
      userId: session.userId,
    });
    revalidatePath("/");
    revalidatePath("/transactions");
    revalidatePath("/budgets");
    revalidatePath("/pots");
    revalidatePath("/recurring-bills");
    revalidatePath("/profile");
    return { ok: true };
  } catch (error) {
    return mapProfileError(error);
  }
}
