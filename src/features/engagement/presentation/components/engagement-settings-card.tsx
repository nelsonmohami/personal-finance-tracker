"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/shared/presentation/components/ui/button";
import { toast } from "@/shared/presentation/components/ui/sonner";
import { cn } from "@/shared/presentation/lib/utils";
import type { EngagementPreferencesDto } from "@/features/engagement/application";
import {
  updateEngagementPreferencesAction,
  updateOnboardingStatusAction,
} from "../actions/engagement.actions";

export interface EngagementSettingsCardProps {
  readonly preferences: EngagementPreferencesDto;
}

export function EngagementSettingsCard({
  preferences,
}: EngagementSettingsCardProps) {
  const router = useRouter();
  const [remindBillsDueSoon, setRemindBillsDueSoon] = useState(
    preferences.remindBillsDueSoon,
  );
  const [remindAddToPot, setRemindAddToPot] = useState(
    preferences.remindAddToPot,
  );
  const [remindUncategorizedTransactions, setRemindUncategorizedTransactions] =
    useState(preferences.remindUncategorizedTransactions);
  const [notifyBudgetOverspending, setNotifyBudgetOverspending] = useState(
    preferences.notifyBudgetOverspending,
  );
  const [notifyUncategorizedTransactions, setNotifyUncategorizedTransactions] =
    useState(preferences.notifyUncategorizedTransactions);
  const [notifyWeeklySpendingReport, setNotifyWeeklySpendingReport] = useState(
    preferences.notifyWeeklySpendingReport,
  );
  const [isSaving, startSaving] = useTransition();
  const [isReplaying, startReplaying] = useTransition();
  const [isHighlighted, setIsHighlighted] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerFocusHighlight = useCallback(() => {
    sectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    setIsHighlighted(true);

    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = setTimeout(() => {
      setIsHighlighted(false);
    }, 1500);

    if (window.location.hash === "#notification-settings") {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }, []);

  useEffect(() => {
    let mountTimer: ReturnType<typeof setTimeout> | null = null;

    if (window.location.hash === "#notification-settings") {
      mountTimer = setTimeout(triggerFocusHighlight, 120);
    }

    function handleHashChange() {
      if (window.location.hash === "#notification-settings") {
        triggerFocusHighlight();
      }
    }

    function handleFocusEvent() {
      triggerFocusHighlight();
    }

    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("focus-notification-settings", handleFocusEvent);

    return () => {
      if (mountTimer) {
        clearTimeout(mountTimer);
      }
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener(
        "focus-notification-settings",
        handleFocusEvent,
      );
    };
  }, [triggerFocusHighlight]);

  const isDirty =
    remindBillsDueSoon !== preferences.remindBillsDueSoon ||
    remindAddToPot !== preferences.remindAddToPot ||
    remindUncategorizedTransactions !==
      preferences.remindUncategorizedTransactions ||
    notifyBudgetOverspending !== preferences.notifyBudgetOverspending ||
    notifyUncategorizedTransactions !==
      preferences.notifyUncategorizedTransactions ||
    notifyWeeklySpendingReport !== preferences.notifyWeeklySpendingReport;

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startSaving(async () => {
      const result = await updateEngagementPreferencesAction({
        remindBillsDueSoon,
        remindAddToPot,
        remindUncategorizedTransactions,
        notifyBudgetOverspending,
        notifyUncategorizedTransactions,
        notifyWeeklySpendingReport,
      });
      if (!result.ok) {
        toast.error(result.error ?? "Could not save preferences.");
        return;
      }
      toast.success("Reminder and notification settings saved.");
      router.refresh();
    });
  }

  function handleReplayOnboarding() {
    startReplaying(async () => {
      const result = await updateOnboardingStatusAction({ status: "pending" });
      if (!result.ok) {
        toast.error(result.error ?? "Could not reset onboarding guide.");
        return;
      }
      toast.success("Onboarding guide reset — opening Overview.");
      router.push("/");
    });
  }

  return (
    <section
      id="notification-settings"
      ref={sectionRef}
      aria-labelledby="engagement-settings-heading"
      className={cn(
        "flex scroll-mt-space-400 flex-col gap-space-300 rounded-xl bg-white p-space-300 transition-all duration-500 md:p-space-400",
        isHighlighted && "ring-2 ring-green ring-offset-2 ring-offset-beige-100 shadow-lg",
      )}
    >
      <div className="flex flex-col gap-space-50">
        <h2
          id="engagement-settings-heading"
          className="text-preset-2 text-grey-900"
        >
          Reminders &amp; Notifications
        </h2>
        <p className="text-preset-4 text-grey-500">
          Choose which in-app reminders and notifications appear in your Alerts
          panel.
        </p>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-space-250">
        <fieldset className="flex flex-col gap-space-150">
          <legend className="mb-space-100 text-preset-5-bold text-grey-500">
            Reminders
          </legend>
          <label className="flex cursor-pointer items-start gap-space-150 text-preset-4 text-grey-900">
            <input
              type="checkbox"
              checked={remindBillsDueSoon}
              onChange={(e) => setRemindBillsDueSoon(e.target.checked)}
              className="mt-1 size-4 accent-grey-900"
            />
            <span>Bills due soon (within 5 days)</span>
          </label>
          <label className="flex cursor-pointer items-start gap-space-150 text-preset-4 text-grey-900">
            <input
              type="checkbox"
              checked={remindAddToPot}
              onChange={(e) => setRemindAddToPot(e.target.checked)}
              className="mt-1 size-4 accent-grey-900"
            />
            <span>Add to savings pots (when no contribution in 14 days)</span>
          </label>
          <label className="flex cursor-pointer items-start gap-space-150 text-preset-4 text-grey-900">
            <input
              type="checkbox"
              checked={remindUncategorizedTransactions}
              onChange={(e) =>
                setRemindUncategorizedTransactions(e.target.checked)
              }
              className="mt-1 size-4 accent-grey-900"
            />
            <span>Uncategorized transactions needing a category</span>
          </label>
        </fieldset>

        <fieldset className="flex flex-col gap-space-150 border-t border-grey-100 pt-space-200">
          <legend className="mb-space-100 text-preset-5-bold text-grey-500">
            Notifications
          </legend>
          <label className="flex cursor-pointer items-start gap-space-150 text-preset-4 text-grey-900">
            <input
              type="checkbox"
              checked={notifyBudgetOverspending}
              onChange={(e) => setNotifyBudgetOverspending(e.target.checked)}
              className="mt-1 size-4 accent-grey-900"
            />
            <span>Budget overspending alerts (80%+ warning &amp; over limit)</span>
          </label>
          <label className="flex cursor-pointer items-start gap-space-150 text-preset-4 text-grey-900">
            <input
              type="checkbox"
              checked={notifyUncategorizedTransactions}
              onChange={(e) =>
                setNotifyUncategorizedTransactions(e.target.checked)
              }
              className="mt-1 size-4 accent-grey-900"
            />
            <span>Uncategorized transaction summary alerts</span>
          </label>
          <label className="flex cursor-pointer items-start gap-space-150 text-preset-4 text-grey-900">
            <input
              type="checkbox"
              checked={notifyWeeklySpendingReport}
              onChange={(e) => setNotifyWeeklySpendingReport(e.target.checked)}
              className="mt-1 size-4 accent-grey-900"
            />
            <span>Weekly spending report (7-day breakdown)</span>
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-space-150 border-t border-grey-100 pt-space-200">
          <Button
            type="button"
            variant="outline"
            disabled={isReplaying}
            onClick={handleReplayOnboarding}
            className="h-[45px] gap-space-100 rounded-lg border-beige-500 bg-white px-space-200 text-preset-4-bold text-grey-900 hover:bg-beige-100"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            <span>
              {isReplaying ? "Resetting..." : "Replay Onboarding Guide"}
            </span>
          </Button>

          <Button
            type="submit"
            disabled={isSaving || !isDirty}
            className="h-[45px] rounded-lg bg-grey-900 px-space-300 text-preset-4-bold text-white hover:bg-grey-500"
          >
            {isSaving ? "Saving..." : "Save Preferences"}
          </Button>
        </div>
      </form>
    </section>
  );
}
