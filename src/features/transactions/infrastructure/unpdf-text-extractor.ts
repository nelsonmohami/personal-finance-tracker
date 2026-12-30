import { extractText, getDocumentProxy } from "unpdf";
import {
  PdfExtractionError,
  type PdfTextExtractorPort,
} from "@/features/transactions/application";

function classifyPdfError(error: unknown, passwordProvided: boolean): PdfExtractionError {
  const message =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  const name = error instanceof Error ? error.name.toLowerCase() : "";

  if (
    name.includes("password") ||
    message.includes("password") ||
    message.includes("encrypted")
  ) {
    if (passwordProvided) {
      return new PdfExtractionError(
        "PDF_INVALID_PASSWORD",
        "Incorrect PDF password. Please try again.",
      );
    }
    return new PdfExtractionError(
      "PDF_PASSWORD_REQUIRED",
      "This PDF is password-protected. Enter the statement password to unlock it.",
    );
  }

  return new PdfExtractionError(
    "PDF_UNREADABLE",
    "Could not read this PDF file. Ensure it is a valid, digitally generated bank statement.",
  );
}

export class UnpdfTextExtractor implements PdfTextExtractorPort {
  async extractText(
    pdfBytes: Uint8Array,
    password?: string,
  ): Promise<{ readonly text: string; readonly totalPages: number }> {
    const trimmedPassword = password?.trim();
    const hasPassword = Boolean(trimmedPassword && trimmedPassword.length > 0);

    try {
      const pdf = await getDocumentProxy(pdfBytes, {
        ...(hasPassword ? { password: trimmedPassword } : {}),
      });
      const result = await extractText(pdf, { mergePages: true });
      const text = Array.isArray(result.text)
        ? result.text.join("\n")
        : String(result.text ?? "");
      return {
        text,
        totalPages: result.totalPages ?? 1,
      };
    } catch (error) {
      throw classifyPdfError(error, hasPassword);
    }
  }
}
