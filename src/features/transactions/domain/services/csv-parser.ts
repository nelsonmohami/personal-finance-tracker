import { Money } from "@/shared/domain";

const MONTH_MAP: Readonly<Record<string, number>> = Object.freeze({
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
});

function formatYmd(year: number, month: number, day: number): string | null {
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseCsv(rawText: string): string[][] {
  const cleaned = rawText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const char = cleaned[i]!;
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (next === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (char === "\r" || char === "\n") {
      if (char === "\r" && next === "\n") {
        i += 1;
      }
      currentRow.push(currentField.trim());
      currentField = "";
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

export function parseStatementAmountCents(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  let working = trimmed;
  let isNegative = false;
  let explicitPositive = false;

  // Accounting negatives: (125.50)
  if (working.startsWith("(") && working.endsWith(")")) {
    isNegative = true;
    working = working.slice(1, -1).trim();
  }

  // Cr / Dr suffix or prefix (common in SA bank statements)
  const crDrSuffix = /\s+(cr|dr)$/i.exec(working);
  if (crDrSuffix) {
    const tag = crDrSuffix[1]!.toLowerCase();
    if (tag === "dr") {
      isNegative = true;
    } else {
      explicitPositive = true;
    }
    working = working.slice(0, crDrSuffix.index).trim();
  }

  // Trailing minus: 125.50-
  if (working.endsWith("-")) {
    isNegative = true;
    working = working.slice(0, -1).trim();
  }

  // Strip currency codes/symbols
  working = working.replace(/^(?:ZAR|USD|EUR|GBP)\s*/i, "");
  working = working.replace(/^[R$€£]\s*/, "");
  working = working.replace(/\s*(?:ZAR|USD|EUR|GBP)$/i, "");

  // Leading sign
  if (working.startsWith("-")) {
    isNegative = true;
    working = working.slice(1).trim();
  } else if (working.startsWith("+")) {
    explicitPositive = true;
    working = working.slice(1).trim();
  }

  // Strip currency symbols that appear after a leading sign (e.g. "-R125.50")
  working = working.replace(/^[R$€£]\s*/, "");

  // Remove space thousands separators (common in SA: "1 250.00")
  working = working.replace(/\s+/g, "");

  // Handle comma/dot separators:
  // If both comma and dot exist, comma is thousands separator ("1,250.50")
  if (working.includes(",") && working.includes(".")) {
    working = working.replace(/,/g, "");
  } else if (working.includes(",")) {
    // If single comma with 1-2 trailing digits (e.g. "125,50"), treat as decimal comma; otherwise thousands
    if (/^\d+,\d{1,2}$/.test(working)) {
      working = working.replace(",", ".");
    } else {
      working = working.replace(/,/g, "");
    }
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(working)) {
    return null;
  }

  try {
    const money = Money.fromDecimal(working);
    if (money.isZero()) {
      return 0;
    }
    if (isNegative && !explicitPositive) {
      return -money.cents;
    }
    return money.cents;
  } catch {
    return null;
  }
}

export function parseStatementDate(
  raw: string,
  fallbackYear?: number,
): string | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }

  // YYYY-MM-DD or YYYY/MM/DD (with optional time suffix)
  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/.exec(
    trimmed,
  );
  if (isoMatch) {
    return formatYmd(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3]),
    );
  }

  // DD/MM/YYYY or DD-MM-YYYY (SA / UK / EU default)
  const dmyMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    // If second > 12, it must be MM/DD/YYYY
    if (second > 12 && first <= 12) {
      return formatYmd(year, first, second);
    }
    return formatYmd(year, second, first);
  }

  // DD MMM YYYY (e.g. "19 Aug 2024" or "19-Aug-2024")
  const dMonYMatch = /^(\d{1,2})[\s-]+([A-Za-z]{3,9})[\s-]+(\d{2,4})$/.exec(
    trimmed,
  );
  if (dMonYMatch) {
    const day = Number(dMonYMatch[1]);
    const month = MONTH_MAP[dMonYMatch[2]!.toLowerCase()];
    const rawYear = Number(dMonYMatch[3]);
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    if (month) {
      return formatYmd(year, month, day);
    }
  }

  // DD MMM (e.g. "19 Aug" — common in FNB / Standard Bank PDFs)
  const dMonMatch = /^(\d{1,2})[\s-]+([A-Za-z]{3,9})$/.exec(trimmed);
  if (dMonMatch && fallbackYear !== undefined) {
    const day = Number(dMonMatch[1]);
    const month = MONTH_MAP[dMonMatch[2]!.toLowerCase()];
    if (month) {
      return formatYmd(fallbackYear, month, day);
    }
  }

  return null;
}

const MONTH_NAME_PATTERN =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

const EMBEDDED_DATE_PATTERNS: readonly RegExp[] = [
  // YYYY-MM-DD or YYYY/MM/DD with optional time
  /\b\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[T\s](?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?)?\b/gi,
  // DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, DD/MM/YY
  /\b(?:0?[1-9]|[12]\d|3[01])[-/.](?:0?[1-9]|1[0-2])[-/.]\d{2,4}\b/g,
  // DD MMM YYYY or DD-MMM-YY
  new RegExp(
    `\\b(?:0?[1-9]|[12]\\d|3[01])[\\s-]+${MONTH_NAME_PATTERN}[\\s-]+\\d{2,4}\\b`,
    "gi",
  ),
  // MMM DD, YYYY or MMM DD YYYY
  new RegExp(
    `\\b${MONTH_NAME_PATTERN}\\s+(?:0?[1-9]|[12]\\d|3[01]),?\\s+\\d{2,4}\\b`,
    "gi",
  ),
  // DD MMM (e.g., "19 Aug" value dates in SA bank statements)
  new RegExp(
    `\\b(?:0?[1-9]|[12]\\d|3[01])[\\s-]+${MONTH_NAME_PATTERN}\\b`,
    "gi",
  ),
  // MMM DD (e.g., "Aug 19")
  new RegExp(
    `\\b${MONTH_NAME_PATTERN}\\s+(?:0?[1-9]|[12]\\d|3[01])\\b`,
    "gi",
  ),
  // Leftover HH:MM or HH:MM:SS timestamps
  /\b(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?\b/g,
];

export function sanitizeStatementDescription(raw: string): string {
  let cleaned = raw;
  for (const pattern of EMBEDDED_DATE_PATTERNS) {
    cleaned = cleaned.replace(pattern, " ");
  }

  return cleaned
    .replace(/\(\s*\)/g, " ")
    .replace(/\[\s*\]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[-–—|•:,/.\s]+/, "")
    .replace(/[-–—|•:,/.\s]+$/, "")
    .trim()
    .slice(0, 80);
}
