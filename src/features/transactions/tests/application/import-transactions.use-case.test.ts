import { describe, expect, it } from "vitest";
import { Money, ValidationError } from "@/shared/domain";
import { FixedClock, InMemoryUnitOfWork } from "@/shared/tests/fakes";
import { AccountBalance } from "@/features/balance/domain";
import { InMemoryAccountBalanceRepository } from "@/features/balance/tests/fakes";
import {
  ImportTransactionsUseCase,
  ParsePdfStatementUseCase,
  PdfExtractionError,
  type PdfTextExtractorPort,
} from "@/features/transactions/application";
import { InMemoryTransactionRepository } from "@/features/transactions/tests/fakes";

class FakePdfTextExtractor implements PdfTextExtractorPort {
  constructor(
    private readonly handler: (
      bytes: Uint8Array,
      password?: string,
    ) => Promise<{ readonly text: string; readonly totalPages: number }>,
  ) {}

  extractText(bytes: Uint8Array, password?: string) {
    return this.handler(bytes, password);
  }
}

function createImportSetup(initialBalance = { current: 50000, income: 50000, expenses: 0 }) {
  const clock = new FixedClock(new Date("2026-03-15T10:00:00.000Z"));
  const unitOfWork = new InMemoryUnitOfWork();
  const transactionRepo = new InMemoryTransactionRepository();
  const balanceRepo = new InMemoryAccountBalanceRepository();

  balanceRepo.seed(
    AccountBalance.create({
      id: "bal-1",
      userId: "user-1",
      current: Money.fromCents(initialBalance.current),
      income: Money.fromCents(initialBalance.income),
      expenses: Money.fromCents(initialBalance.expenses),
      updatedAt: new Date("2026-03-01T00:00:00.000Z"),
    }),
  );

  const importUseCase = new ImportTransactionsUseCase(
    transactionRepo,
    balanceRepo,
    unitOfWork,
    clock,
  );

  return { clock, unitOfWork, transactionRepo, balanceRepo, importUseCase };
}

describe("ParsePdfStatementUseCase", () => {
  it("extracts and parses SA bank PDF statement text into preview rows", async () => {
    const extractor = new FakePdfTextExtractor(async () => ({
      text: [
        "Capitec Bank Statement",
        "Statement Period: 01 Mar 2026 - 31 Mar 2026",
        "02/03/2026  CHECKERS HYPER  -250.50  4749.50",
        "05/03/2026  SALARY DEPOSIT  15000.00  19749.50",
      ].join("\n"),
      totalPages: 1,
    }));

    const useCase = new ParsePdfStatementUseCase(
      extractor,
      new FixedClock(new Date("2026-03-15T10:00:00.000Z")),
    );

    const result = await useCase.execute({
      pdfBytes: new Uint8Array([0x25, 0x50, 0x44, 0x46]),
    });

    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]?.category).toBe("Groceries");
    expect(result.latestBalanceCents).toBe(1974950);
    expect(result.totalPages).toBe(1);
  });

  it("propagates PDF_PASSWORD_REQUIRED for encrypted PDFs", async () => {
    const extractor = new FakePdfTextExtractor(async () => {
      throw new PdfExtractionError(
        "PDF_PASSWORD_REQUIRED",
        "Password required.",
      );
    });

    const useCase = new ParsePdfStatementUseCase(
      extractor,
      new FixedClock(new Date("2026-03-15T10:00:00.000Z")),
    );

    await expect(
      useCase.execute({ pdfBytes: new Uint8Array([1, 2, 3]) }),
    ).rejects.toThrow(PdfExtractionError);
  });

  it("rejects scanned/image-only PDFs with no extractable text", async () => {
    const extractor = new FakePdfTextExtractor(async () => ({
      text: "   ",
      totalPages: 2,
    }));

    const useCase = new ParsePdfStatementUseCase(
      extractor,
      new FixedClock(new Date("2026-03-15T10:00:00.000Z")),
    );

    await expect(
      useCase.execute({ pdfBytes: new Uint8Array([1, 2, 3]) }),
    ).rejects.toThrow(ValidationError);
  });
});

describe("ImportTransactionsUseCase", () => {
  it("preserves identical same-day rows on first import and deduplicates across PDF and CSV re-uploads", async () => {
    const { importUseCase, balanceRepo, unitOfWork } = createImportSetup();

    const first = await importUseCase.execute({
      userId: "user-1",
      source: "pdf_import",
      balanceMode: "none",
      rows: [
        {
          dateYmd: "2026-03-01",
          name: "Vida E Caffe",
          category: "Dining Out",
          amountCents: -4500,
          recurring: false,
        },
        {
          dateYmd: "2026-03-01",
          name: "Vida E Caffe",
          category: "Dining Out",
          amountCents: -4500,
          recurring: false,
        },
      ],
    });

    expect(first).toEqual({ importedCount: 2, skippedCount: 0 });
    expect(unitOfWork.committedCount).toBe(1);
    expect((await balanceRepo.findByUserId("user-1"))?.current.cents).toBe(
      50000,
    );

    // Re-import overlapping CSV containing both previous rows + 1 new row
    const second = await importUseCase.execute({
      userId: "user-1",
      source: "csv_import",
      balanceMode: "none",
      rows: [
        {
          dateYmd: "2026-03-01",
          name: "Vida E Caffe",
          category: "Dining Out",
          amountCents: -4500,
          recurring: false,
        },
        {
          dateYmd: "2026-03-01",
          name: "Vida E Caffe",
          category: "Dining Out",
          amountCents: -4500,
          recurring: false,
        },
        {
          dateYmd: "2026-03-02",
          name: "Checkers",
          category: "Groceries",
          amountCents: -20000,
          recurring: false,
        },
      ],
    });

    expect(second).toEqual({ importedCount: 1, skippedCount: 2 });
  });

  it("applies net balance delta in apply_delta mode and sets statement balance in set_statement_balance mode", async () => {
    const { importUseCase, balanceRepo } = createImportSetup({
      current: 10000,
      income: 10000,
      expenses: 0,
    });

    await importUseCase.execute({
      userId: "user-1",
      source: "csv_import",
      balanceMode: "apply_delta",
      rows: [
        {
          dateYmd: "2026-03-01",
          name: "Salary",
          category: "General",
          amountCents: 20000,
          recurring: false,
        },
        {
          dateYmd: "2026-03-02",
          name: "Groceries",
          category: "Groceries",
          amountCents: -5000,
          recurring: false,
        },
      ],
    });

    const afterDelta = await balanceRepo.findByUserId("user-1");
    expect(afterDelta?.current.cents).toBe(25000);
    expect(afterDelta?.income.cents).toBe(30000);
    expect(afterDelta?.expenses.cents).toBe(5000);

    await importUseCase.execute({
      userId: "user-1",
      source: "pdf_import",
      balanceMode: "set_statement_balance",
      statementBalanceCents: 42000,
      rows: [
        {
          dateYmd: "2026-03-03",
          name: "Uber",
          category: "Transportation",
          amountCents: -3000,
          recurring: false,
        },
      ],
    });

    const afterStatement = await balanceRepo.findByUserId("user-1");
    expect(afterStatement?.current.cents).toBe(42000);
    expect(afterStatement?.expenses.cents).toBe(8000);
  });
});
