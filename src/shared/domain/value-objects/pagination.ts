import { ValidationError } from "../errors/validation.error";

export interface PaginationInput {
  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
}

export type PageButtonDescriptor =
  | { readonly type: "page"; readonly page: number; readonly isCurrent: boolean }
  | { readonly type: "ellipsis"; readonly key: string };

export class Pagination {
  static readonly DEFAULT_PAGE = 1;
  static readonly DEFAULT_PAGE_SIZE = 10;

  readonly page: number;
  readonly pageSize: number;
  readonly totalItems: number;
  readonly totalPages: number;
  readonly offset: number;
  readonly hasPrevious: boolean;
  readonly hasNext: boolean;

  private constructor(
    page: number,
    pageSize: number,
    totalItems: number,
    totalPages: number,
  ) {
    this.page = page;
    this.pageSize = pageSize;
    this.totalItems = totalItems;
    this.totalPages = totalPages;
    this.offset = (page - 1) * pageSize;
    this.hasPrevious = page > 1;
    this.hasNext = page < totalPages;
    Object.freeze(this);
  }

  static create(input: PaginationInput): Pagination {
    const { page, pageSize, totalItems } = input;

    if (
      typeof pageSize !== "number" ||
      !Number.isSafeInteger(pageSize) ||
      pageSize < 1
    ) {
      throw new ValidationError(
        `Invalid pageSize: ${String(pageSize)}. Expected a positive safe integer.`,
        { pageSize: "Page size must be a positive integer." },
        { received: pageSize },
      );
    }

    if (
      typeof totalItems !== "number" ||
      !Number.isSafeInteger(totalItems) ||
      totalItems < 0
    ) {
      throw new ValidationError(
        `Invalid totalItems: ${String(totalItems)}. Expected a non-negative safe integer.`,
        { totalItems: "Total items must be a non-negative integer." },
        { received: totalItems },
      );
    }

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
    const normalizedPage = Pagination.clampPage(page, totalPages);

    return new Pagination(normalizedPage, pageSize, totalItems, totalPages);
  }

  static clampPage(requestedPage: number, totalPages: number): number {
    const maxPage = Math.max(1, totalPages);

    if (typeof requestedPage !== "number" || !Number.isFinite(requestedPage)) {
      return Pagination.DEFAULT_PAGE;
    }

    const floored = Math.trunc(requestedPage);
    if (floored < 1) {
      return 1;
    }

    if (floored > maxPage) {
      return maxPage;
    }

    return floored;
  }

  getPageDescriptors(maxVisiblePages = 5): readonly PageButtonDescriptor[] {
    if (this.totalPages <= 0) {
      return [];
    }

    if (this.totalPages <= maxVisiblePages) {
      return Array.from({ length: this.totalPages }, (_, index) => {
        const pageNumber = index + 1;
        return {
          type: "page" as const,
          page: pageNumber,
          isCurrent: pageNumber === this.page,
        };
      });
    }

    const descriptors: PageButtonDescriptor[] = [];
    const pages = new Set<number>([1, this.totalPages, this.page]);

    if (this.page <= 2) {
      pages.add(2);
      pages.add(3);
    } else if (this.page >= this.totalPages - 1) {
      pages.add(this.totalPages - 2);
      pages.add(this.totalPages - 1);
    } else {
      pages.add(this.page - 1);
      pages.add(this.page + 1);
    }

    const sortedPages = Array.from(pages)
      .filter((p) => p >= 1 && p <= this.totalPages)
      .sort((a, b) => a - b);

    for (let i = 0; i < sortedPages.length; i += 1) {
      const current = sortedPages[i]!;
      const previous = sortedPages[i - 1];

      if (previous !== undefined && current - previous > 1) {
        descriptors.push({
          type: "ellipsis",
          key: `ellipsis-${previous}-${current}`,
        });
      }

      descriptors.push({
        type: "page",
        page: current,
        isCurrent: current === this.page,
      });
    }

    return descriptors;
  }
}
