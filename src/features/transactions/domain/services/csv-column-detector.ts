export type CsvAmountMode = "single" | "debit_credit";

export interface DetectedCsvColumns {
  readonly headerRowIndex: number;
  readonly headers: readonly string[];
  readonly dateColumn: number | null;
  readonly descriptionColumn: number | null;
  readonly amountMode: CsvAmountMode;
  readonly amountColumn: number | null;
  readonly debitColumn: number | null;
  readonly creditColumn: number | null;
  readonly balanceColumn: number | null;
}

const DATE_KEYWORDS = ["date", "posting date", "transaction date", "value date"];
const DESCRIPTION_KEYWORDS = [
  "description",
  "narrative",
  "details",
  "merchant",
  "payee",
  "recipient",
  "reference",
  "particulars",
  "memo",
  "name",
];
const AMOUNT_KEYWORDS = ["amount", "value", "total", "transaction amount"];
const DEBIT_KEYWORDS = ["debit", "money out", "withdrawal", "outflow", "dr"];
const CREDIT_KEYWORDS = ["credit", "money in", "deposit", "inflow", "cr"];
const BALANCE_KEYWORDS = ["balance", "running balance", "available balance"];

function normalizeHeader(cell: string): string {
  return cell.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
}

function matchesAny(header: string, keywords: readonly string[]): boolean {
  const normalized = normalizeHeader(header);
  return keywords.some(
    (keyword) => normalized === keyword || normalized.includes(keyword),
  );
}

function findColumnIndex(
  headers: readonly string[],
  keywords: readonly string[],
  exclude: ReadonlySet<number> = new Set(),
): number | null {
  // Exact match first
  for (let i = 0; i < headers.length; i += 1) {
    if (exclude.has(i)) {
      continue;
    }
    const normalized = normalizeHeader(headers[i] ?? "");
    if (keywords.includes(normalized)) {
      return i;
    }
  }
  // Substring match second
  for (let i = 0; i < headers.length; i += 1) {
    if (exclude.has(i)) {
      continue;
    }
    if (matchesAny(headers[i] ?? "", keywords)) {
      return i;
    }
  }
  return null;
}

export function detectCsvHeaderAndColumns(
  rows: readonly (readonly string[])[],
): DetectedCsvColumns {
  if (rows.length === 0) {
    return {
      headerRowIndex: 0,
      headers: [],
      dateColumn: null,
      descriptionColumn: null,
      amountMode: "single",
      amountColumn: null,
      debitColumn: null,
      creditColumn: null,
      balanceColumn: null,
    };
  }

  // Scan first 15 rows to skip bank metadata preambles
  const scanLimit = Math.min(rows.length, 15);
  let headerRowIndex = 0;
  let bestScore = -1;

  for (let i = 0; i < scanLimit; i += 1) {
    const row = rows[i]!;
    const nonEmptyCount = row.filter((cell) => cell.trim().length > 0).length;
    if (nonEmptyCount < 2) {
      continue;
    }

    let score = 0;
    if (findColumnIndex(row, DATE_KEYWORDS) !== null) score += 3;
    if (findColumnIndex(row, DESCRIPTION_KEYWORDS) !== null) score += 3;
    if (findColumnIndex(row, AMOUNT_KEYWORDS) !== null) score += 2;
    if (findColumnIndex(row, DEBIT_KEYWORDS) !== null) score += 2;
    if (findColumnIndex(row, CREDIT_KEYWORDS) !== null) score += 2;
    if (findColumnIndex(row, BALANCE_KEYWORDS) !== null) score += 1;

    if (score > bestScore) {
      bestScore = score;
      headerRowIndex = i;
    }
  }

  const headers = rows[headerRowIndex] ?? [];
  const used = new Set<number>();

  const dateColumn = findColumnIndex(headers, DATE_KEYWORDS, used);
  if (dateColumn !== null) used.add(dateColumn);

  const descriptionColumn = findColumnIndex(headers, DESCRIPTION_KEYWORDS, used);
  if (descriptionColumn !== null) used.add(descriptionColumn);

  const balanceColumn = findColumnIndex(headers, BALANCE_KEYWORDS, used);
  if (balanceColumn !== null) used.add(balanceColumn);

  const debitColumn = findColumnIndex(headers, DEBIT_KEYWORDS, used);
  const creditColumn = findColumnIndex(
    headers,
    CREDIT_KEYWORDS,
    debitColumn !== null ? new Set([...used, debitColumn]) : used,
  );
  const amountColumn = findColumnIndex(headers, AMOUNT_KEYWORDS, used);

  const amountMode: CsvAmountMode =
    debitColumn !== null && creditColumn !== null && amountColumn === null
      ? "debit_credit"
      : "single";

  return {
    headerRowIndex,
    headers,
    dateColumn,
    descriptionColumn,
    amountMode,
    amountColumn,
    debitColumn,
    creditColumn,
    balanceColumn,
  };
}
