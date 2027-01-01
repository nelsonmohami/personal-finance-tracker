import { describe, expect, it } from "vitest";
import { matchStatementRowToPot } from "@/features/transactions/domain";

describe("matchStatementRowToPot", () => {
  const pots = [
    { id: "pot-1", name: "Savings" },
    { id: "pot-2", name: "Holiday Fund" },
  ] as const;

  it("matches statement descriptions containing a user pot name", () => {
    const match = matchStatementRowToPot("FNB TRANSFER TO HOLIDAY FUND", pots);
    expect(match).toEqual({ isPotCandidate: true, matchedPotId: "pot-2" });
  });

  it("matches generic pot transfer keywords even when no specific pot name matches", () => {
    const match = matchStatementRowToPot("MONTHLY SAVINGS POT CONTRIBUTION", [
      { id: "pot-9", name: "Car" },
    ]);
    expect(match).toEqual({ isPotCandidate: true, matchedPotId: null });
  });

  it("returns false for normal merchant descriptions", () => {
    const match = matchStatementRowToPot("CHECKERS HYPER SANDTON", pots);
    expect(match).toEqual({ isPotCandidate: false, matchedPotId: null });
  });
});
