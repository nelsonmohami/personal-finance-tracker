import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/shared/presentation/components/layout/sidebar";
import { BottomNav } from "@/shared/presentation/components/layout/bottom-nav";
import { MobileTopBar } from "@/shared/presentation/components/layout/mobile-top-bar";
import {
  NavigationProgressBar,
  NavigationProgressProvider,
} from "@/shared/presentation/components/layout/navigation-progress-bar";
import { getContainer } from "@/infrastructure/container";
import { NotificationCenterButton } from "@/features/engagement/presentation";

async function AuthenticatedDashboardShell({
  children,
}: {
  children: ReactNode;
}) {
  const container = getContainer();
  const session = await container.sessionService.getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const engagement = await container.getEngagementSummaryUseCase.execute({
    userId: session.userId,
    currencyCode: session.currency,
    financialMonthStartDay: session.financialMonthStartDay,
  });

  const navUser = {
    name: session.name,
    image: session.image ?? null,
  };

  return (
    <NavigationProgressProvider>
      <div className="flex min-h-screen bg-background text-foreground">
        <Sidebar
          user={navUser}
          alertsSlot={
            <div data-tour="notifications">
              <NotificationCenterButton summary={engagement} variant="sidebar" />
            </div>
          }
        />
        <div className="relative flex min-w-0 flex-1 flex-col lg:-ml-5">
          <MobileTopBar
            user={navUser}
            alertsSlot={
              <div data-tour="notifications">
                <NotificationCenterButton
                  summary={engagement}
                  variant="topbar"
                />
              </div>
            }
          />
          <NavigationProgressBar />
          <main className="flex-1 min-w-0 px-space-200 pt-space-300 pb-[76px] md:px-space-300 md:pt-space-400 md:pb-[106px] lg:ml-5 lg:px-space-500 lg:pb-space-400">
            <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-space-400">
              {children}
            </div>
          </main>
        </div>
        <BottomNav />
      </div>
    </NavigationProgressProvider>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <AuthenticatedDashboardShell>{children}</AuthenticatedDashboardShell>
    </Suspense>
  );
}
