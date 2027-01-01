import { NotFoundError } from "@/shared/domain";
import type { UserRepository } from "@/features/identity/domain";
import type { UserProfileDto } from "../dtos/profile.dto";

const MEMBER_SINCE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function toUserProfileDto(
  user: {
    readonly id: string;
    readonly name: string;
    readonly email: { readonly value: string };
    readonly image: string | null;
    readonly currency: { readonly code: UserProfileDto["currency"] };
    readonly financialMonthStartDay: number;
    readonly createdAt: Date;
  },
  demoEmail: string,
  hasPassword = true,
): UserProfileDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email.value,
    image: user.image,
    currency: user.currency.code,
    financialMonthStartDay: user.financialMonthStartDay,
    isDemoAccount: user.email.value.toLowerCase() === demoEmail.toLowerCase(),
    hasPassword,
    createdAtIso: user.createdAt.toISOString(),
    formattedMemberSince: MEMBER_SINCE_FORMATTER.format(user.createdAt),
  };
}

export class GetUserProfileUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly demoEmail: string,
  ) {}

  async execute(userId: string): Promise<UserProfileDto> {
    const [user, hasPassword] = await Promise.all([
      this.userRepository.findById(userId),
      this.userRepository.hasCredentialPassword(userId),
    ]);
    if (!user) {
      throw new NotFoundError("User account not found.", { userId });
    }

    return toUserProfileDto(user, this.demoEmail, hasPassword);
  }
}
