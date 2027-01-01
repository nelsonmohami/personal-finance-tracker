import type { CurrencyCode } from "@/shared/domain";

export const AVATAR_PRESETS = [
  { id: "default", label: "Charcoal", value: null, bgHex: "#201f24" },
  { id: "green", label: "Green", value: "preset:#277c78", bgHex: "#277c78" },
  { id: "purple", label: "Purple", value: "preset:#826cb0", bgHex: "#826cb0" },
  { id: "blue", label: "Blue", value: "preset:#3f82b2", bgHex: "#3f82b2" },
  { id: "orange", label: "Orange", value: "preset:#be6c49", bgHex: "#be6c49" },
  { id: "magenta", label: "Magenta", value: "preset:#934f6f", bgHex: "#934f6f" },
  { id: "navy", label: "Navy", value: "preset:#626070", bgHex: "#626070" },
] as const;

export const ALLOWED_AVATAR_VALUES = new Set<string>(
  AVATAR_PRESETS.filter((preset) => preset.value !== null).map(
    (preset) => preset.value!,
  ),
);

export interface UserProfileDto {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly image: string | null;
  readonly currency: CurrencyCode;
  readonly financialMonthStartDay: number;
  readonly isDemoAccount: boolean;
  readonly hasPassword: boolean;
  readonly createdAtIso: string;
  readonly formattedMemberSince: string;
}

export interface UpdateFinancialMonthStartDayInput {
  readonly userId: string;
  readonly financialMonthStartDay: number;
}

export interface UpdateProfileInput {
  readonly userId: string;
  readonly name: string;
  readonly image: string | null;
}

export interface ChangePasswordInput {
  readonly userId: string;
  readonly currentPassword: string;
  readonly newPassword: string;
  readonly confirmPassword: string;
  readonly revokeOtherSessions?: boolean;
}

export interface DeleteAccountInput {
  readonly userId: string;
  readonly confirmationEmail: string;
}
