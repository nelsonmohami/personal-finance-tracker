import type { Clock } from "@/shared/application/ports/clock";

export class FixedClock implements Clock {
  private currentMs: number;

  constructor(initialDate: Date = new Date("2024-08-19T14:23:11.000Z")) {
    if (!(initialDate instanceof Date) || Number.isNaN(initialDate.getTime())) {
      throw new Error("FixedClock requires a valid Date instance.");
    }
    this.currentMs = initialDate.getTime();
  }

  now(): Date {
    return new Date(this.currentMs);
  }

  set(date: Date): void {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      throw new Error("FixedClock.set requires a valid Date instance.");
    }
    this.currentMs = date.getTime();
  }

  advanceByMs(ms: number): void {
    if (!Number.isFinite(ms)) {
      throw new Error("FixedClock.advanceByMs requires a finite number.");
    }
    this.currentMs += ms;
  }
}
