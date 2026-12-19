"use client";

import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { THEME_COLOR_CATALOG, type ThemeColorHex } from "@/shared/domain";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/presentation/components/ui/dialog";
import { Input } from "@/shared/presentation/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/presentation/components/ui/select";
import { toast } from "@/shared/presentation/components/ui/sonner";
import { POT_MAX_NAME_LENGTH } from "@/features/pots/domain";
import type { PotDto } from "@/features/pots/application";
import { createPotAction, updatePotAction } from "../actions/pot.actions";
import { potFormSchema, type PotFormValues } from "../schemas/pot.schema";

export interface PotFormDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly mode: "create" | "edit";
  readonly pot?: PotDto | null;
  readonly usedThemes: ReadonlySet<ThemeColorHex>;
  readonly currencySymbol: string;
}

function centsToInputValue(cents: number): string {
  return (cents / 100).toFixed(2);
}

function pickInitialTheme(
  pot: PotDto | null | undefined,
  usedThemes: ReadonlySet<ThemeColorHex>,
): ThemeColorHex {
  if (pot) {
    return pot.themeHex;
  }
  const firstUnused = THEME_COLOR_CATALOG.find((t) => !usedThemes.has(t.hex));
  return firstUnused ? firstUnused.hex : THEME_COLOR_CATALOG[0]!.hex;
}

export function PotFormDialog({
  open,
  onOpenChange,
  mode,
  pot,
  usedThemes,
  currencySymbol,
}: PotFormDialogProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm<PotFormValues>({
    resolver: zodResolver(potFormSchema),
    values: {
      name: mode === "edit" && pot ? pot.name : "",
      target:
        mode === "edit" && pot ? centsToInputValue(pot.targetCents) : "",
      theme: pickInitialTheme(mode === "edit" ? pot : null, usedThemes),
    },
  });

  const watchedName = useWatch({ control, name: "name" }) ?? "";
  const watchedTheme = useWatch({ control, name: "theme" });
  const remainingChars = Math.max(0, POT_MAX_NAME_LENGTH - watchedName.length);

  const onSubmit = (values: PotFormValues) => {
    setFormError(null);
    startTransition(async () => {
      const result =
        mode === "edit" && pot
          ? await updatePotAction(pot.id, values)
          : await createPotAction(values);

      if (result.ok) {
        toast.success(
          mode === "edit"
            ? `Updated "${values.name.trim()}" pot.`
            : `Created "${values.name.trim()}" pot.`,
        );
        onOpenChange(false);
        return;
      }

      if (result.fieldErrors) {
        for (const [field, message] of Object.entries(result.fieldErrors)) {
          if (field === "name" || field === "target" || field === "theme") {
            setError(field, { message });
          }
        }
      }
      if (result.error) {
        setFormError(result.error);
      }
      toast.error(
        result.error ??
          Object.values(result.fieldErrors ?? {})[0] ??
          "Could not save pot.",
      );
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-xl bg-white p-space-300 sm:max-w-[560px] md:p-space-400">
        <DialogHeader className="gap-space-200 text-left">
          <DialogTitle className="text-preset-1 text-grey-900">
            {mode === "edit" ? "Edit Pot" : "Add New Pot"}
          </DialogTitle>
          <DialogDescription className="text-preset-4 text-grey-500">
            {mode === "edit"
              ? "If your saving targets change, feel free to update your pots."
              : "Create a pot to set savings targets. These can help keep you on track as you save for special purchases."}
          </DialogDescription>
        </DialogHeader>

        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red/30 bg-red/10 px-space-200 py-space-150 text-preset-4 text-red"
          >
            {formError}
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-space-200"
        >
          {/* Pot Name */}
          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="pot-name"
              className="text-preset-5-bold text-grey-500"
            >
              Pot Name
            </label>
            <Input
              id="pot-name"
              type="text"
              maxLength={POT_MAX_NAME_LENGTH}
              placeholder="e.g. Rainy Days"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? "pot-name-error" : "pot-name-counter"
              }
              disabled={isPending}
              {...register("name")}
              className="h-[45px] border-beige-500 bg-white px-space-200 text-preset-4 text-grey-900"
            />
            <div className="flex items-center justify-between gap-space-100">
              {errors.name ? (
                <p
                  id="pot-name-error"
                  role="alert"
                  className="text-preset-5 text-red"
                >
                  {errors.name.message}
                </p>
              ) : (
                <span />
              )}
              <span
                id="pot-name-counter"
                className="text-preset-5 text-grey-500"
              >
                {remainingChars} of {POT_MAX_NAME_LENGTH} characters left
              </span>
            </div>
          </div>

          {/* Target */}
          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="pot-target"
              className="text-preset-5-bold text-grey-500"
            >
              Target
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-space-200 top-1/2 -translate-y-1/2 text-preset-4 text-beige-500"
              >
                {currencySymbol}
              </span>
              <Input
                id="pot-target"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 2000"
                aria-invalid={Boolean(errors.target)}
                aria-describedby={errors.target ? "pot-target-error" : undefined}
                disabled={isPending}
                {...register("target")}
                className="h-[45px] border-beige-500 bg-white pl-9 pr-space-200 text-preset-4 text-grey-900"
              />
            </div>
            {errors.target && (
              <p
                id="pot-target-error"
                role="alert"
                className="text-preset-5 text-red"
              >
                {errors.target.message}
              </p>
            )}
          </div>

          {/* Theme */}
          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="pot-theme"
              className="text-preset-5-bold text-grey-500"
            >
              Theme
            </label>
            <Select
              value={watchedTheme}
              onValueChange={(value) =>
                setValue("theme", value, { shouldValidate: true })
              }
              disabled={isPending}
            >
              <SelectTrigger
                id="pot-theme"
                aria-invalid={Boolean(errors.theme)}
                className="h-[45px] w-full border-beige-500 bg-white px-space-200 text-preset-4 text-grey-900"
              >
                <SelectValue placeholder="Select a theme color" />
              </SelectTrigger>
              <SelectContent className="max-h-[260px]">
                {THEME_COLOR_CATALOG.map((color) => {
                  const isOwnTheme = mode === "edit" && pot?.themeHex === color.hex;
                  const isUsedByOther = usedThemes.has(color.hex) && !isOwnTheme;

                  return (
                    <SelectItem
                      key={color.hex}
                      value={color.hex}
                      disabled={isUsedByOther}
                    >
                      <span className="flex w-full items-center justify-between gap-space-150">
                        <span className="inline-flex items-center gap-space-150">
                          <span
                            className="size-4 shrink-0 rounded-full"
                            style={{ backgroundColor: color.hex }}
                            aria-hidden="true"
                          />
                          <span>{color.name}</span>
                        </span>
                        {isUsedByOther && (
                          <span className="text-preset-5 text-grey-500">
                            Already used
                          </span>
                        )}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            {errors.theme && (
              <p role="alert" className="text-preset-5 text-red">
                {errors.theme.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="mt-space-100 h-[53px] w-full rounded-lg bg-grey-900 text-preset-4-bold text-white hover:bg-grey-500 focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2"
          >
            {isPending
              ? mode === "edit"
                ? "Saving..."
                : "Adding Pot..."
              : mode === "edit"
                ? "Save Changes"
                : "Add Pot"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
