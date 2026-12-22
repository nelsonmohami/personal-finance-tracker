import { DomainError } from "@/shared/domain";

export type PdfExtractionErrorCode =
  | "PDF_PASSWORD_REQUIRED"
  | "PDF_INVALID_PASSWORD"
  | "PDF_UNREADABLE";

export class PdfExtractionError extends DomainError {
  readonly code: PdfExtractionErrorCode;
  readonly pdfCode: PdfExtractionErrorCode;

  constructor(code: PdfExtractionErrorCode, message: string) {
    super(message);
    this.code = code;
    this.pdfCode = code;
  }
}

export interface PdfTextExtractorPort {
  extractText(
    pdfBytes: Uint8Array,
    password?: string,
  ): Promise<{ readonly text: string; readonly totalPages: number }>;
}
