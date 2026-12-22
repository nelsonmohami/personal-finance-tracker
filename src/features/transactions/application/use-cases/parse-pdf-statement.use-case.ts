import { ValidationError } from "@/shared/domain";
import type { Clock } from "@/shared/application/ports";
import { parsePdfStatementLines } from "@/features/transactions/domain";
import type {
  ParsePdfStatementInput,
  ParsePdfStatementResultDto,
} from "../dtos/statement-import.dto";
import type { PdfTextExtractorPort } from "../ports/pdf-text-extractor.port";

export const MAX_STATEMENT_IMPORT_ROWS = 1000;

export class ParsePdfStatementUseCase {
  constructor(
    private readonly pdfTextExtractor: PdfTextExtractorPort,
    private readonly clock: Clock,
  ) {}

  async execute(
    input: ParsePdfStatementInput,
  ): Promise<ParsePdfStatementResultDto> {
    if (input.pdfBytes.byteLength === 0) {
      throw new ValidationError("Uploaded PDF file is empty.", {
        file: "Select a non-empty PDF statement.",
      });
    }

    const extracted = await this.pdfTextExtractor.extractText(
      input.pdfBytes,
      input.password,
    );

    if (extracted.text.trim().length < 10) {
      throw new ValidationError(
        "No readable text was found in this PDF. Scanned or image-only PDFs are not supported — please download a digital PDF or CSV statement from your bank.",
        {
          file: "No readable text found. Upload a digitally generated PDF or CSV statement.",
        },
      );
    }

    const fallbackYear = this.clock.now().getUTCFullYear();
    const parsed = parsePdfStatementLines(extracted.text, fallbackYear);

    if (parsed.rows.length === 0) {
      throw new ValidationError(
        "No transaction lines could be recognized in this PDF. Try exporting a CSV statement from your bank instead.",
        {
          file: "No transactions found in this PDF.",
        },
      );
    }

    if (parsed.rows.length > MAX_STATEMENT_IMPORT_ROWS) {
      throw new ValidationError(
        `Statement contains ${parsed.rows.length} rows, which exceeds the ${MAX_STATEMENT_IMPORT_ROWS}-row limit per import.`,
        {
          file: `Statements are limited to ${MAX_STATEMENT_IMPORT_ROWS} transactions per upload.`,
        },
      );
    }

    return {
      rows: parsed.rows.map((row) => ({
        dateYmd: row.dateYmd,
        description: row.description,
        amountCents: row.amountCents,
        balanceCents: row.balanceCents,
        category: row.suggestedCategory,
        recurring: false,
      })),
      latestBalanceCents: parsed.latestBalanceCents,
      totalPages: extracted.totalPages,
      skippedLinesCount: parsed.skippedLinesCount,
    };
  }
}
