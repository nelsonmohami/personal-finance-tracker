import { describe, expect, it } from "vitest";
import { Pagination, ValidationError } from "@/shared/domain";

describe("Pagination", () => {
  it("computes totalPages, offset, and navigation flags for multi-page datasets", () => {
    const first = Pagination.create({ page: 1, pageSize: 10, totalItems: 32 });
    expect(first.page).toBe(1);
    expect(first.pageSize).toBe(10);
    expect(first.totalItems).toBe(32);
    expect(first.totalPages).toBe(4);
    expect(first.offset).toBe(0);
    expect(first.hasPrevious).toBe(false);
    expect(first.hasNext).toBe(true);

    const middle = Pagination.create({ page: 2, pageSize: 10, totalItems: 32 });
    expect(middle.page).toBe(2);
    expect(middle.offset).toBe(10);
    expect(middle.hasPrevious).toBe(true);
    expect(middle.hasNext).toBe(true);

    const last = Pagination.create({ page: 4, pageSize: 10, totalItems: 32 });
    expect(last.page).toBe(4);
    expect(last.offset).toBe(30);
    expect(last.hasPrevious).toBe(true);
    expect(last.hasNext).toBe(false);
  });

  it("handles zero totalItems cleanly without negative offsets", () => {
    const empty = Pagination.create({ page: 3, pageSize: 10, totalItems: 0 });
    expect(empty.page).toBe(1);
    expect(empty.totalPages).toBe(0);
    expect(empty.offset).toBe(0);
    expect(empty.hasPrevious).toBe(false);
    expect(empty.hasNext).toBe(false);
    expect(empty.getPageDescriptors()).toEqual([]);
  });

  it("clamps pages below 1, above totalPages, and non-finite inputs", () => {
    const below = Pagination.create({ page: -5, pageSize: 10, totalItems: 25 });
    expect(below.page).toBe(1);
    expect(below.offset).toBe(0);

    const above = Pagination.create({ page: 99, pageSize: 10, totalItems: 25 });
    expect(above.page).toBe(3);
    expect(above.offset).toBe(20);
    expect(above.hasNext).toBe(false);

    const nonFinite = Pagination.create({
      page: Number.NaN,
      pageSize: 10,
      totalItems: 25,
    });
    expect(nonFinite.page).toBe(1);
  });

  it("rejects invalid pageSize and totalItems values with ValidationError", () => {
    expect(() =>
      Pagination.create({ page: 1, pageSize: 0, totalItems: 10 }),
    ).toThrow(ValidationError);

    expect(() =>
      Pagination.create({ page: 1, pageSize: -10, totalItems: 10 }),
    ).toThrow(ValidationError);

    expect(() =>
      Pagination.create({ page: 1, pageSize: 10.5, totalItems: 10 }),
    ).toThrow(ValidationError);

    expect(() =>
      Pagination.create({ page: 1, pageSize: 10, totalItems: -1 }),
    ).toThrow(ValidationError);
  });

  it("builds contiguous descriptors for small page counts and ellipsis descriptors for large ones", () => {
    const small = Pagination.create({ page: 2, pageSize: 10, totalItems: 40 });
    expect(small.getPageDescriptors()).toEqual([
      { type: "page", page: 1, isCurrent: false },
      { type: "page", page: 2, isCurrent: true },
      { type: "page", page: 3, isCurrent: false },
      { type: "page", page: 4, isCurrent: false },
    ]);

    const large = Pagination.create({ page: 5, pageSize: 10, totalItems: 100 });
    expect(large.getPageDescriptors()).toEqual([
      { type: "page", page: 1, isCurrent: false },
      { type: "ellipsis", key: "ellipsis-1-4" },
      { type: "page", page: 4, isCurrent: false },
      { type: "page", page: 5, isCurrent: true },
      { type: "page", page: 6, isCurrent: false },
      { type: "ellipsis", key: "ellipsis-6-10" },
      { type: "page", page: 10, isCurrent: false },
    ]);
  });
});
