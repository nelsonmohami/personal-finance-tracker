import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import { GuestGuard } from "@/features/identity/presentation";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-beige-100" />}>
      <GuestGuard>
        <div className="flex min-h-screen flex-col bg-beige-100 lg:flex-row lg:p-space-250">
          {/* Mobile & Tablet Compact Top Brand Header */}
          <header className="flex h-[70px] w-full shrink-0 items-center justify-center rounded-b-lg bg-grey-900 px-space-300 lg:hidden">
            <Image
              src="/assets/images/logo-large.svg"
              alt="finance"
              width={122}
              height={22}
              priority
              className="h-[21.76px] w-[121.454px]"
            />
          </header>

          {/* Desktop Split Brand Panel */}
          <aside
            aria-label="Personal Finance overview"
            className="hidden lg:flex lg:w-[560px] lg:shrink-0 lg:flex-col lg:justify-between rounded-xl bg-grey-900 p-space-500 text-white"
          >
            <div>
              <Image
                src="/assets/images/logo-large.svg"
                alt="finance"
                width={122}
                height={22}
                priority
                className="h-[21.76px] w-[121.454px]"
              />
            </div>

            <div className="flex flex-col gap-space-300">
              <h2 className="text-preset-1 text-white">
                Keep track of your money and save for your future
              </h2>
              <p className="text-preset-4 text-white/90">
                Personal finance app puts you in control of your spending. Track
                transactions, set budgets, and add to savings pots easily.
              </p>
            </div>
          </aside>

          {/* Centered Auth Card Area */}
          <main className="flex flex-1 items-center justify-center px-space-200 py-space-400 md:px-space-500">
            <div className="w-full max-w-[560px] rounded-xl bg-white p-space-300 md:p-space-400">
              {children}
            </div>
          </main>
        </div>
      </GuestGuard>
    </Suspense>
  );
}
