import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { Skeleton } from "@/shared/presentation/components/ui/skeleton";
import { getContainer } from "@/infrastructure/container";
import { EngagementSettingsCard } from "@/features/engagement/presentation";
import { ProfileView } from "@/features/identity/presentation";

export const metadata: Metadata = {
  title: "Profile | Personal Finance Tracker",
};

function ProfileSkeleton() {
  return (
    <>
      <PageHeader title="Profile" />
      <div
        aria-busy="true"
        aria-label="Loading profile settings"
        className="grid grid-cols-1 items-start gap-space-300 xl:grid-cols-2"
      >
        <div className="flex flex-col gap-space-300">
          <Skeleton className="h-[360px] w-full rounded-xl bg-grey-300/45" />
          <Skeleton className="h-[200px] w-full rounded-xl bg-grey-300/45" />
        </div>
        <div className="flex flex-col gap-space-300">
          <Skeleton className="h-[360px] w-full rounded-xl bg-grey-300/45" />
          <Skeleton className="h-[180px] w-full rounded-xl bg-grey-300/45" />
        </div>
      </div>
    </>
  );
}

async function ProfileContent() {
  const container = getContainer();
  const session = await container.sessionService.requireSession();
  const [profile, engagement] = await Promise.all([
    container.getUserProfileUseCase.execute(session.userId),
    container.getEngagementSummaryUseCase.execute({
      userId: session.userId,
      currencyCode: session.currency,
      financialMonthStartDay: session.financialMonthStartDay,
    }),
  ]);

  return (
    <ProfileView
      profile={profile}
      engagementCard={
        <EngagementSettingsCard preferences={engagement.preferences} />
      }
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
