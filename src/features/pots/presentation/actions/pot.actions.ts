"use server";

import { revalidatePath } from "next/cache";
import {
  Currency,
  DomainError,
  Money,
  NotFoundError,
  ValidationError,
} from "@/shared/domain";
import { getContainer } from "@/infrastructure/container";
import { InsufficientPotFundsError } from "@/features/pots/domain";
import {
  potFormSchema,
  potMoneySchema,
  transferBetweenPotsSchema,
  type PotFormValues,
  type PotMoneyValues,
  type TransferBetweenPotsValues,
} from "../schemas/pot.schema";

export interface PotActionResult {
  readonly ok: boolean;
  readonly error?: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

function mapPotError(error: unknown, currency: Currency): PotActionResult {
  if (error instanceof ValidationError) {
    return {
      ok: false,
      error: error.message,
      fieldErrors: error.fieldErrors,
    };
  }

  if (error instanceof DomainError && error.code === "INSUFFICIENT_FUNDS") {
    const availableCents =
      typeof error.details?.availableCents === "number"
        ? error.details.availableCents
        : 0;
    const available = Money.fromCents(availableCents).format(currency);
    return {
      ok: false,
      fieldErrors: {
        amount: `Exceeds available balance (${available}).`,
      },
    };
  }

  if (error instanceof InsufficientPotFundsError) {
    const available = Money.fromCents(error.availableCents).format(currency);
    return {
      ok: false,
      fieldErrors: {
        amount: `Exceeds pot balance (${available}).`,
      },
    };
  }

  if (error instanceof NotFoundError) {
    return {
      ok: false,
      error: "This pot could not be found.",
    };
  }

  return {
    ok: false,
    error: "Something went wrong. Please try again.",
  };
}

export async function createPotAction(
  values: PotFormValues,
): Promise<PotActionResult> {
  const parsed = potFormSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { ok: false, fieldErrors };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.createPotUseCase.execute({
      userId: session.userId,
      name: parsed.data.name,
      targetDecimal: parsed.data.target,
      themeHex: parsed.data.theme,
      currencyCode: session.currency,
    });
    revalidatePath("/pots");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapPotError(error, currency);
  }
}

export async function updatePotAction(
  potId: string,
  values: PotFormValues,
): Promise<PotActionResult> {
  const parsed = potFormSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { ok: false, fieldErrors };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.updatePotUseCase.execute({
      id: potId,
      userId: session.userId,
      name: parsed.data.name,
      targetDecimal: parsed.data.target,
      themeHex: parsed.data.theme,
      currencyCode: session.currency,
    });
    revalidatePath("/pots");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapPotError(error, currency);
  }
}

export async function deletePotAction(potId: string): Promise<PotActionResult> {
  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.deletePotUseCase.execute({
      id: potId,
      userId: session.userId,
    });
    revalidatePath("/pots");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapPotError(error, currency);
  }
}

export async function depositToPotAction(
  potId: string,
  values: PotMoneyValues,
): Promise<PotActionResult> {
  const parsed = potMoneySchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: {
        amount: parsed.error.issues[0]?.message ?? "Invalid amount.",
      },
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.depositToPotUseCase.execute({
      id: potId,
      userId: session.userId,
      amountDecimal: parsed.data.amount,
      currencyCode: session.currency,
    });
    revalidatePath("/pots");
    revalidatePath("/transactions");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapPotError(error, currency);
  }
}

export async function withdrawFromPotAction(
  potId: string,
  values: PotMoneyValues,
): Promise<PotActionResult> {
  const parsed = potMoneySchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: {
        amount: parsed.error.issues[0]?.message ?? "Invalid amount.",
      },
    };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.withdrawFromPotUseCase.execute({
      id: potId,
      userId: session.userId,
      amountDecimal: parsed.data.amount,
      currencyCode: session.currency,
    });
    revalidatePath("/pots");
    revalidatePath("/transactions");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapPotError(error, currency);
  }
}

export async function transferBetweenPotsAction(
  sourcePotId: string,
  values: TransferBetweenPotsValues,
): Promise<PotActionResult> {
  const parsed = transferBetweenPotsSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { ok: false, fieldErrors };
  }

  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const currency = Currency.fromCode(session.currency);

  try {
    await container.transferBetweenPotsUseCase.execute({
      sourcePotId,
      destinationPotId: parsed.data.destinationPotId,
      userId: session.userId,
      amountDecimal: parsed.data.amount,
      currencyCode: session.currency,
    });
    revalidatePath("/pots");
    revalidatePath("/transactions");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    return mapPotError(error, currency);
  }
}
