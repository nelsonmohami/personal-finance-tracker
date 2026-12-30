import type { TransactionCategoryValue } from "@/shared/domain";
import {
  parseStatementAmountCents,
  parseStatementDate,
  sanitizeStatementDescription,
} from "./csv-parser";
import { categorizeTransactionDescription } from "./transaction-categorizer";

export interface ParsedStatementRow {
  readonly dateYmd: string;
  readonly description: string;
  readonly amountCents: number;
  readonly balanceCents: number | null;
  readonly suggestedCategory: TransactionCategoryValue;
}

export interface PdfStatementParseResult {
  readonly rows: readonly ParsedStatementRow[];
  readonly latestBalanceCents: number | null;
  readonly skippedLinesCount: number;
}

const IGNORED_LINE_PATTERNS: readonly RegExp[] = [
  /^page\s+\d+(?:\s+of\s+\d+)?$/i,
  /\b(?:opening|closing|brought\s+forward|carried\s+forward|balance\s+b\/f|balance\s+c\/f|total\s+(?:debits|credits|fees))\b/i,
  /^(?:date|posting\s+date|transaction\s+date)\b.*\b(?:description|details|narrative|amount|balance)\b/i,
  /^(?:statement\s+(?:date|period|number)|account\s+(?:number|holder|type)|branch\s+code|vat\s+reg)/i,
];

// Matches a leading date token on a bank statement line:
// 1. YYYY-MM-DD or YYYY/MM/DD
// 2. DD/MM/YYYY or DD-MM-YYYY
// 3. DD MMM YYYY or DD MMM
const LEADING_DATE_REGEX =
  /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}(?:\s+\d{2,4})?)\s+(.+)$/;

// Matches a monetary token at the end of a line (optional sign, optional currency, grouped or ungrouped digits, 2 decimals, optional trailing minus or Cr/Dr)
const TRAILING_AMOUNT_REGEX =
  /\s+([+-]?\s*(?:R|\$|€|£)?\s*(?:\(\s*)?(?:\d{1,3}(?:[\s,]\d{3})+|\d+)(?:[.,]\d{2})(?:\s*\))?-?(?:\s*(?:Cr|Dr))?)$/i;

function inferStatementYear(rawText: string, fallbackYear: number): number {
  // Look for explicit 4-digit year near statement period / date headers
  const periodMatch =
    /(?:statement\s+(?:period|date)|from|to|period)\s*[:\-]?\s*[^\n]*\b(20\d{2})\b/i.exec(
      rawText,
    );
  if (periodMatch) {
    return Number(periodMatch[1]);
  }

  // Fallback to any 4-digit year in the first 1,500 chars
  const head = rawText.slice(0, 1500);
  const yearMatch = /\b(20\d{2})\b/.exec(head);
  if (yearMatch) {
    return Number(yearMatch[1]);
  }

  return fallbackYear;
}

function isIgnoredLine(line: string): boolean {
  return IGNORED_LINE_PATTERNS.some((pattern) => pattern.test(line));
}

function cleanDescription(raw: string): string {
  return sanitizeStatementDescription(raw);
}

export function parsePdfStatementLines(
  rawText: string,
  fallbackYear: number = new Date().getUTCFullYear(),
): PdfStatementParseResult {
  const statementYear = inferStatementYear(rawText, fallbackYear);
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/\t+/g, "  ").trim())
    .filter((line) => line.length > 0);

  const rows: ParsedStatementRow[] = [];
  let latestBalanceCents: number | null = null;
  let skippedLinesCount = 0;

  for (const line of lines) {
    if (isIgnoredLine(line)) {
      skippedLinesCount += 1;
      continue;
    }

    const dateMatch = LEADING_DATE_REGEX.exec(line);
    if (!dateMatch) {
      skippedLinesCount += 1;
      continue;
    }

    const rawDate = dateMatch[1]!;
    let remainder = dateMatch[2]!.trim();

    const dateYmd = parseStatementDate(rawDate, statementYear);
    if (!dateYmd) {
      skippedLinesCount += 1;
      continue;
    }

    // Extract up to 2 trailing monetary tokens (typically: [amount, runningBalance] or [amount])
    const extractedAmounts: { raw: string; cents: number }[] = [];
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const amountMatch = TRAILING_AMOUNT_REGEX.exec(remainder);
      if (!amountMatch) {
        break;
      }
      const rawAmount = amountMatch[1]!.trim();
      const cents = parseStatementAmountCents(rawAmount);
      if (cents === null) {
        break;
      }
      extractedAmounts.unshift({ raw: rawAmount, cents });
      remainder = remainder.slice(0, amountMatch.index).trim();
    }

    if (extractedAmounts.length === 0) {
      skippedLinesCount += 1;
      continue;
    }

    const description = cleanDescription(remainder);
    if (description.length === 0) {
      skippedLinesCount += 1;
      continue;
    }

    let amountCents: number;
    let balanceCents: number | null = null;

    if (extractedAmounts.length >= 2) {
      amountCents = extractedAmounts[0]!.cents;
      const candidateBalance = extractedAmounts[1]!.cents;
      balanceCents = candidateBalance >= 0 ? candidateBalance : null;
    } else {
      amountCents = extractedAmounts[0]!.cents;
    }

    if (amountCents === 0) {
      skippedLinesCount += 1;
      continue;
    }

    if (balanceCents !== null) {
      latestBalanceCents = balanceCents;
    }

    rows.push({
      dateYmd,
      description,
      amountCents,
      balanceCents,
      suggestedCategory: categorizeTransactionDescription(description),
    });
  }

  return {
    rows,
    latestBalanceCents,
    skippedLinesCount,
  };
}
