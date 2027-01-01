"use client";

import { useState, useTransition, type ReactNode } from "react";
import { LogOut, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import { PageHeader } from "@/shared/presentation/components/layout/page-header";
import { useNavigationProgress } from "@/shared/presentation/components/layout/navigation-progress-bar";
import type { UserProfileDto } from "@/features/identity/application";
import { logoutAction } from "../actions/auth.actions";
import { CurrencyPreferenceCard } from "./currency-preference-card";
import { DeleteAccountDialog } from "./delete-account-dialog";
import { FinancialMonthCard } from "./financial-month-card";
import { ProfileDetailsCard } from "./profile-details-card";
import { ResetAccountDataDialog } from "./reset-account-data-dialog";
import { SecurityCard } from "./security-card";

export interface ProfileViewProps {
  readonly profile: UserProfileDto;
  readonly engagementCard?: ReactNode;
}

export function ProfileView({ profile, engagementCard }: ProfileViewProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [isSigningOut, startSignOut] = useTransition();
  const { start, done } = useNavigationProgress();

  function handleSignOut() {
    start();
    startSignOut(async () => {
      try {
        await logoutAction();
      } finally {
        done();
      }
    });
  }

  return (
    <>
      <PageHeader
        title="Profile"
        action={
          <button
            type="button"
            disabled={isSigningOut}
            onClick={handleSignOut}
            className="inline-flex h-[48px] items-center justify-center gap-space-150 rounded-lg border border-beige-500 bg-white px-space-250 text-preset-4-bold text-grey-900 transition-colors hover:border-grey-900 hover:bg-beige-100/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span>{isSigningOut ? "Signing Out..." : "Sign Out"}</span>
          </button>
        }
      />

      <div className="flex flex-col gap-space-300">
        <div className="grid grid-cols-1 items-start gap-space-300 xl:grid-cols-2">
          <div className="flex flex-col gap-space-300">
            <ProfileDetailsCard profile={profile} />
            <CurrencyPreferenceCard profile={profile} />
            <FinancialMonthCard profile={profile} />
          </div>

          <div className="flex flex-col gap-space-300">
            {engagementCard}
            <SecurityCard profile={profile} />

            {/* Danger Zone */}
            <section
              aria-labelledby="danger-zone-heading"
              className="flex flex-col gap-space-250 rounded-xl border border-red/25 bg-white p-space-300 md:p-space-400"
            >
              <div className="flex flex-col gap-space-50">
                <h2
                  id="danger-zone-heading"
                  className="text-preset-2 text-red"
                >
                  Danger Zone
                </h2>
                <p className="text-preset-4 text-grey-500">
                  Permanently delete your account and all associated balances,
                  transactions, budgets, and savings pots.
                </p>
              </div>

              {profile.isDemoAccount ? (
                <div
                  role="note"
                  className="flex items-start gap-space-150 rounded-lg border border-beige-500/40 bg-beige-100 p-space-200 text-preset-4 text-grey-900"
                >
                  <ShieldAlert
                    className="mt-0.5 size-4 shrink-0 text-grey-500"
                    aria-hidden="true"
                  />
                  <span>
                    Data reset and account deletion are disabled for the shared
                    demo account.
                  </span>
                </div>
              ) : null}

              <div className="flex flex-wrap justify-end gap-space-150">
                <button
                  type="button"
                  disabled={profile.isDemoAccount}
                  onClick={() => setResetDialogOpen(true)}
                  className="inline-flex h-[48px] items-center justify-center gap-space-150 rounded-lg border border-red/40 bg-white px-space-250 text-preset-4-bold text-red transition-colors hover:bg-red/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  <span>Reset Financial Data</span>
                </button>
                <button
                  type="button"
                  disabled={profile.isDemoAccount}
                  onClick={() => setDeleteDialogOpen(true)}
                  className="inline-flex h-[48px] items-center justify-center gap-space-150 rounded-lg bg-red px-space-300 text-preset-4-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  <span>Delete Account</span>
                </button>
              </div>
            </section>
          </div>
        </div>

        <ResetAccountDataDialog
          open={resetDialogOpen}
          onOpenChange={setResetDialogOpen}
        />

        <DeleteAccountDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          accountEmail={profile.email}
        />
      </div>
    </>
  );
}
