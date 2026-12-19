"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

interface ProgressSnapshot {
  readonly visible: boolean;
  readonly progress: number;
}

const REVEAL_DELAY_MS = 100;
const TRICKLE_INTERVAL_MS = 220;
const COMPLETE_FADE_MS = 240;
const SAFETY_TIMEOUT_MS = 12_000;

class ProgressStore {
  private snapshot: ProgressSnapshot = { visible: false, progress: 0 };
  private readonly listeners = new Set<() => void>();
  private revealTimer: ReturnType<typeof setTimeout> | null = null;
  private trickleTimer: ReturnType<typeof setInterval> | null = null;
  private fadeTimer: ReturnType<typeof setTimeout> | null = null;
  private safetyTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingCount = 0;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): ProgressSnapshot => this.snapshot;

  private emit(next: ProgressSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) {
      listener();
    }
  }

  private clearActiveTimers(): void {
    if (this.revealTimer) {
      clearTimeout(this.revealTimer);
      this.revealTimer = null;
    }
    if (this.trickleTimer) {
      clearInterval(this.trickleTimer);
      this.trickleTimer = null;
    }
    if (this.safetyTimer) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
  }

  start = (): void => {
    this.pendingCount += 1;

    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.snapshot.visible) {
      if (this.snapshot.progress >= 95) {
        this.emit({ visible: true, progress: 25 });
      }
      return;
    }

    if (this.revealTimer) {
      return;
    }

    this.revealTimer = setTimeout(() => {
      this.revealTimer = null;
      if (this.pendingCount <= 0) {
        return;
      }

      this.emit({ visible: true, progress: 22 });

      this.trickleTimer = setInterval(() => {
        const current = this.snapshot.progress;
        if (current >= 90) {
          return;
        }
        const increment = Math.max(1.5, (92 - current) * 0.18);
        this.emit({
          visible: true,
          progress: Math.min(90, current + increment),
        });
      }, TRICKLE_INTERVAL_MS);

      this.safetyTimer = setTimeout(() => {
        this.resetAll();
      }, SAFETY_TIMEOUT_MS);
    }, REVEAL_DELAY_MS);
  };

  done = (): void => {
    if (this.pendingCount > 0) {
      this.pendingCount -= 1;
    }
    if (this.pendingCount > 0) {
      return;
    }
    this.finishVisual();
  };

  settleNavigation = (): void => {
    this.pendingCount = 0;
    this.finishVisual();
  };

  private finishVisual(): void {
    this.clearActiveTimers();

    if (!this.snapshot.visible) {
      return;
    }

    this.emit({ visible: true, progress: 100 });
    this.fadeTimer = setTimeout(() => {
      this.fadeTimer = null;
      this.emit({ visible: false, progress: 0 });
    }, COMPLETE_FADE_MS);
  }

  resetAll = (): void => {
    this.pendingCount = 0;
    this.clearActiveTimers();
    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.snapshot.visible || this.snapshot.progress !== 0) {
      this.emit({ visible: false, progress: 0 });
    }
  };
}

interface NavigationProgressContextValue {
  readonly store: ProgressStore;
  readonly start: () => void;
  readonly done: () => void;
}

const NavigationProgressContext =
  createContext<NavigationProgressContextValue | null>(null);

function RouteSettlementListener({ store }: { store: ProgressStore }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const lastRouteKeyRef = useRef<string>(routeKey);

  useEffect(() => {
    if (lastRouteKeyRef.current !== routeKey) {
      lastRouteKeyRef.current = routeKey;
      store.settleNavigation();
    }
  }, [routeKey, store]);

  return null;
}

export function NavigationProgressProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [store] = useState(() => new ProgressStore());

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("href")?.startsWith("#")
      ) {
        return;
      }

      let targetUrl: URL;
      try {
        targetUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (targetUrl.origin !== window.location.origin) {
        return;
      }

      const currentUrl = new URL(window.location.href);
      if (
        targetUrl.pathname === currentUrl.pathname &&
        targetUrl.search === currentUrl.search
      ) {
        return;
      }

      store.start();
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      store.resetAll();
    };
  }, [store]);

  const value = useMemo<NavigationProgressContextValue>(
    () => ({
      store,
      start: store.start,
      done: store.done,
    }),
    [store],
  );

  return (
    <NavigationProgressContext.Provider value={value}>
      <Suspense fallback={null}>
        <RouteSettlementListener store={store} />
      </Suspense>
      {children}
    </NavigationProgressContext.Provider>
  );
}

const NOOP_PROGRESS = {
  start: () => { },
  done: () => { },
  trackAction: async <T,>(action: () => Promise<T>): Promise<T> => action(),
};

export function useNavigationProgress() {
  const ctx = useContext(NavigationProgressContext);

  const trackAction = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      if (!ctx) {
        return action();
      }
      ctx.start();
      try {
        return await action();
      } finally {
        ctx.done();
      }
    },
    [ctx],
  );

  if (!ctx) {
    return NOOP_PROGRESS;
  }

  return {
    start: ctx.start,
    done: ctx.done,
    trackAction,
  };
}

const SERVER_SNAPSHOT: ProgressSnapshot = Object.freeze({
  visible: false,
  progress: 0,
});

export function NavigationProgressBar() {
  const ctx = useContext(NavigationProgressContext);
  const snapshot = useSyncExternalStore(
    ctx ? ctx.store.subscribe : () => () => { },
    ctx ? ctx.store.getSnapshot : () => SERVER_SNAPSHOT,
    () => SERVER_SNAPSHOT,
  );

  return (
    <div
      role={snapshot.visible ? "progressbar" : undefined}
      aria-label={snapshot.visible ? "Loading page" : undefined}
      aria-valuemin={snapshot.visible ? 0 : undefined}
      aria-valuemax={snapshot.visible ? 100 : undefined}
      aria-valuenow={snapshot.visible ? Math.round(snapshot.progress) : undefined}
      aria-hidden={!snapshot.visible}
      className="pointer-events-none sticky top-0 z-20 -mb-[3px] h-[3px] w-full overflow-hidden"
    >
      <div
        className="h-full bg-green transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${snapshot.progress}%`,
          opacity: snapshot.visible ? 1 : 0,
        }}
      />
    </div>
  );
}
