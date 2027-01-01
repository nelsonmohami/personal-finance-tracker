"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Bell,
  CalendarDays,
  PieChart,
  PiggyBank,
  Receipt,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/shared/presentation/components/ui/button";
import { toast } from "@/shared/presentation/components/ui/sonner";
import type { OnboardingStatus } from "@/features/engagement/domain";
import { updateOnboardingStatusAction } from "../actions/engagement.actions";

interface TourStep {
  readonly target: string;
  readonly icon: typeof Wallet;
  readonly title: string;
  readonly description: string;
}

const ONBOARDING_STEPS: readonly TourStep[] = [
  {
    target: "balance",
    icon: Wallet,
    title: "Your Account Balance",
    description:
      "Track your live Current Balance, Income, and Expenses here. Click Edit on the dark balance card anytime to reconcile your real bank balance.",
  },
  {
    target: "month-selector",
    icon: CalendarDays,
    title: "Switch Financial Months",
    description:
      "Browse your active financial month or step back to inspect previous months' income, budgets, and bills. You can set your payday start day (1–28) in Profile.",
  },
  {
    target: "pots",
    icon: PiggyBank,
    title: "Savings Pots & Transfers",
    description:
      "Organize savings goals into dedicated pots, move money in/out or between pots with automatic ledger tracking, and monitor progress at a glance.",
  },
  {
    target: "transactions",
    icon: Receipt,
    title: "Transactions & Statement Import",
    description:
      "See your latest activity here, or head to the Transactions page to add manual entries and upload PDF/CSV bank statements (with Pot sync confirmation).",
  },
  {
    target: "budgets",
    icon: PieChart,
    title: "Category Budgets & Bills",
    description:
      "Keep monthly spending within category limits using the donut chart breakdown, and track Paid, Upcoming, and Due Soon recurring bills right below.",
  },
  {
    target: "notifications",
    icon: Bell,
    title: "Reminders & Weekly Reports",
    description:
      "Open Alerts in the sidebar anytime to see bills due soon, overspent budgets, uncategorized transactions, and your 7-day spending report. Customize every toggle in Profile.",
  },
];

interface TargetRect {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

const HIGHLIGHT_PADDING = 8;
const POPOVER_MAX_WIDTH = 420;
const VIEWPORT_MARGIN = 16;
const POPOVER_ESTIMATED_HEIGHT = 240;

function findVisibleTourElement(target: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(
    `[data-tour="${target}"]`,
  );
  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return node;
    }
  }
  return null;
}

export interface OnboardingGuideDialogProps {
  readonly initialStatus: OnboardingStatus;
}

export function OnboardingGuideDialog({
  initialStatus,
}: OnboardingGuideDialogProps) {
  const [open, setOpen] = useState(initialStatus === "pending");
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1024, height: 768 });
  const [isPending, startTransition] = useTransition();

  const step = ONBOARDING_STEPS[stepIndex]!;
  const StepIcon = step.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === ONBOARDING_STEPS.length - 1;

  const measureTarget = useCallback(() => {
    setViewport({
      width: window.innerWidth,
      height: window.innerHeight,
    });

    const el = findVisibleTourElement(step.target);
    if (!el) {
      setTargetRect(null);
      return;
    }

    const rect = el.getBoundingClientRect();
    setTargetRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    });
  }, [step.target]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const el = findVisibleTourElement(step.target);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    const initialTimer = setTimeout(measureTarget, 80);
    const settleTimer = setTimeout(measureTarget, 360);

    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);

    return () => {
      clearTimeout(initialTimer);
      clearTimeout(settleTimer);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [open, step.target, measureTarget]);

  const persistStatus = useCallback(
    (status: "completed" | "skipped") => {
      startTransition(async () => {
        const result = await updateOnboardingStatusAction({ status });
        if (!result.ok) {
          toast.error(result.error ?? "Could not save onboarding status.");
          return;
        }
        setOpen(false);
        if (status === "completed") {
          toast.success(
            "Tour complete! You can replay this guide anytime from Profile.",
          );
        }
      });
    },
    [],
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPending) {
        persistStatus("skipped");
      } else if (event.key === "ArrowRight" && !isLast && !isPending) {
        setStepIndex((prev) => Math.min(ONBOARDING_STEPS.length - 1, prev + 1));
      } else if (event.key === "ArrowLeft" && !isFirst && !isPending) {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isFirst, isLast, isPending, persistStatus]);

  if (!open) {
    return null;
  }

  // Calculate floating popover position anchored to the highlighted target
  const cardWidth = Math.min(
    POPOVER_MAX_WIDTH,
    viewport.width - VIEWPORT_MARGIN * 2,
  );

  let popoverStyle: React.CSSProperties;
  let arrowPlacement: "top" | "bottom" | "none" = "none";
  let arrowLeftPx = cardWidth / 2;

  if (targetRect) {
    const spaceBelow =
      viewport.height - (targetRect.top + targetRect.height + HIGHLIGHT_PADDING);
    const spaceAbove = targetRect.top - HIGHLIGHT_PADDING;
    const placeBelow =
      spaceBelow >= POPOVER_ESTIMATED_HEIGHT || spaceBelow >= spaceAbove;

    const targetCenterX = targetRect.left + targetRect.width / 2;
    const unclampedLeft = targetCenterX - cardWidth / 2;
    const clampedLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(unclampedLeft, viewport.width - cardWidth - VIEWPORT_MARGIN),
    );

    arrowLeftPx = Math.max(
      24,
      Math.min(cardWidth - 24, targetCenterX - clampedLeft),
    );

    if (placeBelow) {
      const top = Math.min(
        targetRect.top + targetRect.height + HIGHLIGHT_PADDING + 12,
        viewport.height - POPOVER_ESTIMATED_HEIGHT - VIEWPORT_MARGIN,
      );
      popoverStyle = {
        top: Math.max(VIEWPORT_MARGIN, top),
        left: clampedLeft,
        width: cardWidth,
      };
      arrowPlacement = "top";
    } else {
      const bottom = Math.max(
        VIEWPORT_MARGIN,
        viewport.height - (targetRect.top - HIGHLIGHT_PADDING - 12),
      );
      popoverStyle = {
        bottom: Math.min(
          bottom,
          viewport.height - POPOVER_ESTIMATED_HEIGHT - VIEWPORT_MARGIN,
        ),
        left: clampedLeft,
        width: cardWidth,
      };
      arrowPlacement = "bottom";
    }
  } else {
    popoverStyle = {
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: cardWidth,
    };
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-tour-title"
      aria-describedby="onboarding-tour-desc"
      className="fixed inset-0 z-50"
    >
      {/* Clickable backdrop (dimmed when no target found) */}
      <div
        aria-hidden="true"
        onClick={() => {
          if (!isPending) {
            persistStatus("skipped");
          }
        }}
        className={`fixed inset-0 ${targetRect ? "bg-transparent" : "bg-grey-900/55"}`}
      />

      {/* Spotlight Cutout around highlighted UI element */}
      {targetRect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl border-2 border-green transition-all duration-300 ease-out"
          style={{
            top: targetRect.top - HIGHLIGHT_PADDING,
            left: targetRect.left - HIGHLIGHT_PADDING,
            width: targetRect.width + HIGHLIGHT_PADDING * 2,
            height: targetRect.height + HIGHLIGHT_PADDING * 2,
            boxShadow: "0 0 0 9999px rgba(32, 31, 36, 0.58)",
          }}
        />
      ) : null}

      {/* Floating Tour Card with Directional Arrow */}
      <div
        style={popoverStyle}
        className="fixed z-10 flex flex-col gap-space-200 rounded-xl border border-grey-100 bg-white p-space-250 shadow-2xl transition-all duration-300 ease-out"
      >
        {arrowPlacement === "top" ? (
          <span
            aria-hidden="true"
            style={{ left: arrowLeftPx }}
            className="absolute -top-2 size-4 -translate-x-1/2 rotate-45 border-l border-t border-grey-100 bg-white"
          />
        ) : null}

        {arrowPlacement === "bottom" ? (
          <span
            aria-hidden="true"
            style={{ left: arrowLeftPx }}
            className="absolute -bottom-2 size-4 -translate-x-1/2 rotate-45 border-b border-r border-grey-100 bg-white"
          />
        ) : null}

        <div className="flex items-start justify-between gap-space-150">
          <div className="flex items-center gap-space-150">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-grey-900 text-white">
              <StepIcon className="size-4" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="inline-flex items-center gap-1 text-preset-5-bold text-green">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Step {stepIndex + 1} of {ONBOARDING_STEPS.length}
              </span>
              <h2
                id="onboarding-tour-title"
                className="text-preset-3 text-grey-900"
              >
                {step.title}
              </h2>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={isPending}
            onClick={() => persistStatus("skipped")}
            aria-label="Skip onboarding guide"
            className="text-grey-500 hover:bg-beige-100 hover:text-grey-900"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <p
          id="onboarding-tour-desc"
          className="text-preset-4 text-grey-500"
        >
          {step.description}
        </p>

        {/* Progress dots */}
        <div className="flex gap-1.5" aria-hidden="true">
          {ONBOARDING_STEPS.map((item, idx) => (
            <span
              key={item.target}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                idx <= stepIndex ? "bg-green" : "bg-grey-100"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-space-100 pt-space-50">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() => persistStatus("skipped")}
            className="text-preset-5-bold text-grey-500 hover:bg-beige-100 hover:text-grey-900"
          >
            Skip Guide
          </Button>

          <div className="flex items-center gap-space-100">
            {!isFirst ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="border-beige-500 bg-white text-preset-5-bold text-grey-900 hover:bg-beige-100"
              >
                Back
              </Button>
            ) : null}

            {isLast ? (
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => persistStatus("completed")}
                className="bg-grey-900 text-preset-5-bold text-white hover:bg-grey-500"
              >
                {isPending ? "Saving..." : "Finish"}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() =>
                  setStepIndex((prev) =>
                    Math.min(ONBOARDING_STEPS.length - 1, prev + 1),
                  )
                }
                className="bg-grey-900 text-preset-5-bold text-white hover:bg-grey-500"
              >
                Next
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
