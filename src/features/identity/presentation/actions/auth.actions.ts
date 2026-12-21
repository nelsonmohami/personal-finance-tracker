"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  ConflictError,
  DomainError,
  UnauthorizedError,
  ValidationError,
} from "@/shared/domain";
import { getContainer } from "@/infrastructure/container";
import {
  loginSchema,
  signupSchema,
  updateCurrencyPreferenceSchema,
  type LoginFormValues,
  type SignupFormValues,
  type UpdateCurrencyPreferenceValues,
} from "../schemas/auth.schema";

export interface AuthActionState {
  readonly error?: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

function mapZodFieldErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function mapDomainErrorToState(error: unknown): AuthActionState {
  if (error instanceof ValidationError) {
    return {
      error: error.message,
      fieldErrors: error.fieldErrors,
    };
  }
  if (error instanceof ConflictError) {
    return {
      error: error.message,
      fieldErrors: { email: error.message },
    };
  }
  if (error instanceof UnauthorizedError) {
    return {
      error: error.message,
    };
  }
  if (error instanceof DomainError) {
    return {
      error: error.message,
    };
  }

  return {
    error: "Something went wrong. Please try again.",
  };
}

export async function loginAction(
  values: LoginFormValues,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Please check your login details.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
    };
  }

  let succeeded = false;
  try {
    await getContainer().loginUserUseCase.execute(parsed.data);
    revalidatePath("/", "layout");
    succeeded = true;
  } catch (error) {
    return mapDomainErrorToState(error);
  }

  if (succeeded) {
    redirect("/");
  }

  return {};
}

export async function signupAction(
  values: SignupFormValues,
): Promise<AuthActionState> {
  const parsed = signupSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Please correct the highlighted fields.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
    };
  }

  let succeeded = false;
  try {
    await getContainer().registerUserUseCase.execute({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      currency: parsed.data.currency,
      includeSampleData: parsed.data.includeSampleData,
      startingBalanceDecimal: parsed.data.includeSampleData
        ? undefined
        : parsed.data.startingBalance,
    });
    revalidatePath("/", "layout");
    succeeded = true;
  } catch (error) {
    return mapDomainErrorToState(error);
  }

  if (succeeded) {
    redirect("/");
  }

  return {};
}

export async function loginDemoAction(): Promise<AuthActionState> {
  let succeeded = false;
  try {
    await getContainer().loginDemoUseCase.execute();
    revalidatePath("/", "layout");
    succeeded = true;
  } catch (error) {
    return mapDomainErrorToState(error);
  }

  if (succeeded) {
    redirect("/");
  }

  return {};
}

export async function logoutAction(): Promise<void> {
  await getContainer().logoutUserUseCase.execute();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function updateCurrencyPreferenceAction(
  values: UpdateCurrencyPreferenceValues,
): Promise<AuthActionState> {
  const parsed = updateCurrencyPreferenceSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Unsupported currency selection.",
      fieldErrors: mapZodFieldErrors(parsed.error.issues),
    };
  }

  let unauthorized = false;
  try {
    const container = getContainer();
    const session = await container.sessionService.requireSession();
    await container.updateCurrencyPreferenceUseCase.execute({
      userId: session.userId,
      currency: parsed.data.currency,
    });
    revalidatePath("/", "layout");
    revalidatePath("/transactions");
    revalidatePath("/budgets");
    revalidatePath("/pots");
    revalidatePath("/recurring-bills");
    return {};
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      unauthorized = true;
    } else {
      return mapDomainErrorToState(error);
    }
  }

  if (unauthorized) {
    redirect("/login");
  }

  return {};
}
