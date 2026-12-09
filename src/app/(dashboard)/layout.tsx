import type { ReactNode } from "react";
import { Sidebar } from "@/shared/presentation/components/layout/sidebar";
import { BottomNav } from "@/shared/presentation/components/layout/bottom-nav";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <main className="flex-1 min-w-0 px-space-200 pt-space-300 pb-[76px] md:px-space-500 md:pt-space-400 md:pb-[106px] lg:pb-space-400">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-space-400">
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
