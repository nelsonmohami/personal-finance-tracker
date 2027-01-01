"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shared/presentation/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "@/shared/presentation/components/ui/pagination";
import { cn } from "@/shared/presentation/lib/utils";
import type { TransactionSortValue } from "@/features/transactions/domain";
import type {
  PaginationDto,
  TransactionCategoryFilter,
} from "@/features/transactions/application";
import { buildTransactionsHref } from "../schemas/transaction-query.schema";

export interface TransactionsPaginationProps {
  readonly pagination: PaginationDto;
  readonly search: string;
  readonly category: TransactionCategoryFilter;
  readonly sort: TransactionSortValue;
  readonly month?: string;
}

export function TransactionsPagination({
  pagination,
  search,
  category,
  sort,
  month,
}: TransactionsPaginationProps) {
  const pathname = usePathname();

  if (pagination.totalPages <= 1) {
    return null;
  }

  const hrefForPage = (targetPage: number) =>
    buildTransactionsHref(pathname, {
      search,
      category,
      sort,
      month,
      page: targetPage,
    });

  const handlePageClick = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navButtonClass =
    "h-10 gap-space-200 rounded-lg border-beige-500 bg-white px-space-200 text-preset-4 text-grey-900 hover:bg-beige-500 hover:text-white focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1";

  return (
    <Pagination
      aria-label="Transactions pagination"
      className="justify-between pt-space-300"
    >
      <PaginationContent className="w-full justify-between gap-space-150">
        {/* Previous */}
        <PaginationItem>
          {pagination.hasPrevious ? (
            <Button asChild variant="outline" className={navButtonClass}>
              <Link
                href={hrefForPage(pagination.page - 1)}
                scroll={false}
                onClick={handlePageClick}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Prev</span>
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled
              aria-label="Previous page"
              className={navButtonClass}
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Prev</span>
            </Button>
          )}
        </PaginationItem>

        {/* Numbered Page Buttons */}
        <PaginationItem>
          <PaginationContent className="gap-space-100">
            {pagination.pageDescriptors.map((descriptor) => {
              if (descriptor.type === "ellipsis") {
                return (
                  <PaginationItem key={descriptor.key}>
                    <PaginationEllipsis className="size-10 text-grey-500" />
                  </PaginationItem>
                );
              }

              return (
                <PaginationItem key={descriptor.page}>
                  <Button
                    asChild
                    variant={descriptor.isCurrent ? "default" : "outline"}
                    size="icon"
                    className={cn(
                      "size-10 rounded-lg text-preset-4 focus-visible:ring-2 focus-visible:ring-grey-900 focus-visible:ring-offset-1",
                      descriptor.isCurrent
                        ? "border-grey-900 bg-grey-900 text-white hover:bg-grey-900/90"
                        : "border-beige-500 bg-white text-grey-900 hover:bg-beige-500 hover:text-white",
                    )}
                  >
                    <Link
                      href={hrefForPage(descriptor.page)}
                      scroll={false}
                      onClick={handlePageClick}
                      aria-current={descriptor.isCurrent ? "page" : undefined}
                      aria-label={`Page ${descriptor.page}`}
                    >
                      {descriptor.page}
                    </Link>
                  </Button>
                </PaginationItem>
              );
            })}
          </PaginationContent>
        </PaginationItem>

        {/* Next */}
        <PaginationItem>
          {pagination.hasNext ? (
            <Button asChild variant="outline" className={navButtonClass}>
              <Link
                href={hrefForPage(pagination.page + 1)}
                scroll={false}
                onClick={handlePageClick}
                aria-label="Next page"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled
              aria-label="Next page"
              className={navButtonClass}
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          )}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
