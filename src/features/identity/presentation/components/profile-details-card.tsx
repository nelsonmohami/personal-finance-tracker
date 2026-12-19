"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import { Input } from "@/shared/presentation/components/ui/input";
import { toast } from "@/shared/presentation/components/ui/sonner";
import { UserAvatar } from "@/shared/presentation/components/ui/user-avatar";
import { USER_MAX_NAME_LENGTH } from "@/features/identity/domain";
import {
  AVATAR_PRESETS,
  type UserProfileDto,
} from "@/features/identity/application";
import { updateProfileAction } from "../actions/profile.actions";
import { updateProfileSchema } from "../schemas/profile.schema";

export interface ProfileDetailsCardProps {
  readonly profile: UserProfileDto;
}

export function ProfileDetailsCard({ profile }: ProfileDetailsCardProps) {
  const [name, setName] = useState(profile.name);
  const [image, setImage] = useState<string | null>(profile.image);
  const [fieldErrors, setFieldErrors] = useState<
    Readonly<Record<string, string>>
  >({});
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { start, done } = useNavigationProgress();

  const remainingChars = USER_MAX_NAME_LENGTH - name.trim().length;
  const isDirty =
    name.trim() !== profile.name || (image ?? null) !== (profile.image ?? null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = updateProfileSchema.safeParse({ name, image });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    start();
    startTransition(async () => {
      try {
        const result = await updateProfileAction(parsed.data);
        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {});
          toast.error(
            result.error ??
              (result.fieldErrors
                ? Object.values(result.fieldErrors)[0]
                : "Could not update profile."),
          );
          return;
        }
        toast.success("Profile details updated.");
        router.refresh();
      } catch {
        toast.error("Something went wrong. Please try again.");
      } finally {
        done();
      }
    });
  }

  return (
    <section
      aria-labelledby="profile-details-heading"
      className="flex flex-col gap-space-300 rounded-xl bg-white p-space-300 md:p-space-400"
    >
      <div className="flex flex-col gap-space-50">
        <h2
          id="profile-details-heading"
          className="text-preset-2 text-grey-900"
        >
          Profile Details
        </h2>
        <p className="text-preset-4 text-grey-500">
          Update your display name and avatar style.
        </p>
      </div>

      {/* Avatar Preview + Presets */}
      <div className="flex flex-col gap-space-250 sm:flex-row sm:items-center">
        <div aria-label={`Avatar preview for ${name || profile.name}`}>
          <UserAvatar name={name || profile.name} image={image} size="lg" />
        </div>

        <div className="flex flex-col gap-space-100">
          <span className="text-preset-5-bold text-grey-500">
            Avatar Color
          </span>
          <div
            role="radiogroup"
            aria-label="Avatar color preset"
            className="flex flex-wrap items-center gap-space-150"
          >
            {AVATAR_PRESETS.map((preset) => {
              const selected = (image ?? null) === preset.value;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={preset.label}
                  title={preset.label}
                  onClick={() => setImage(preset.value)}
                  className="inline-flex size-8 items-center justify-center rounded-full text-white ring-offset-2 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900"
                  style={{
                    backgroundColor: preset.bgHex,
                    boxShadow: selected ? `0 0 0 2px #fff, 0 0 0 4px ${preset.bgHex}` : undefined,
                  }}
                >
                  {selected ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-space-200"
        noValidate
      >
        <div className="flex flex-col gap-space-50">
          <label
            htmlFor="profile-name-input"
            className="text-preset-5-bold text-grey-500"
          >
            Display Name
          </label>
          <Input
            id="profile-name-input"
            type="text"
            maxLength={USER_MAX_NAME_LENGTH}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (fieldErrors.name) {
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.name;
                  return next;
                });
              }
            }}
            aria-invalid={Boolean(fieldErrors.name)}
          />
          <div className="flex items-center justify-between gap-space-100">
            {fieldErrors.name ? (
              <p role="alert" className="text-preset-5 text-red">
                {fieldErrors.name}
              </p>
            ) : (
              <span />
            )}
            <span className="text-preset-5 text-grey-500">
              {Math.max(0, remainingChars)} characters left
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-space-200 sm:grid-cols-2">
          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="profile-email-readonly"
              className="text-preset-5-bold text-grey-500"
            >
              Email Address
            </label>
            <Input
              id="profile-email-readonly"
              type="email"
              value={profile.email}
              readOnly
              disabled
              className="bg-beige-100/60 text-grey-500"
            />
          </div>

          <div className="flex flex-col gap-space-50">
            <label
              htmlFor="profile-member-since"
              className="text-preset-5-bold text-grey-500"
            >
              Member Since
            </label>
            <Input
              id="profile-member-since"
              type="text"
              value={profile.formattedMemberSince}
              readOnly
              disabled
              className="bg-beige-100/60 text-grey-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-space-100">
          <button
            type="submit"
            disabled={isPending || !isDirty}
            className="inline-flex h-[48px] items-center justify-center rounded-lg bg-grey-900 px-space-300 text-preset-4-bold text-white transition-colors hover:bg-grey-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </section>
  );
}
