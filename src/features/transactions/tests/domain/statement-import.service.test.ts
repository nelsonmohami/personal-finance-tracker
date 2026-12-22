import { describe, expect, it } from "vitest";
import {
  categorizeTransactionDescription,
  computeStatementFingerprint,
  detectCsvHeaderAndColumns,
  parseCsv,
  parsePdfStatementLines,
  parseStatementAmountCents,
  parseStatementDate,
  sanitizeStatementDescription,
} from "@/features/transactions/domain";

describe("CSV & PDF statement import domain services", () => {
  it("parses RFC-4180 CSV with BOM, quoted commas, escaped quotes, and CRLF", () => {
    const csv =
      '\uFEFFDate,Description,Amount,Balance\r\n' +
      '2026-03-01,"CHECKERS HYPER, SANDTON",-250.50,4836.00\r\n' +
      '2026-03-02,"Nando""s Grill",-145.00,4691.00\r\n\r\n';

    const rows = parseCsv(csv);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toEqual([
      "2026-03-01",
      "CHECKERS HYPER, SANDTON",
      "-250.50",
      "4836.00",
    ]);
    expect(rows[2]?.[1]).toBe('Nando"s Grill');
  });

  it("detects headers past bank metadata preamble and identifies debit/credit vs signed amount", () => {
    const fnbStyle = [
      ["Account Statement", "FNB Cheque Account"],
      ["Account Number", "62001234567"],
      ["Date", "Description", "Debit", "Credit", "Balance"],
      ["2026/03/01", "WOOLWORTHS", "320.00", "", "4500.00"],
    ];

    const detected = detectCsvHeaderAndColumns(fnbStyle);
    expect(detected.headerRowIndex).toBe(2);
    expect(detected.dateColumn).toBe(0);
    expect(detected.descriptionColumn).toBe(1);
    expect(detected.amountMode).toBe("debit_credit");
    expect(detected.debitColumn).toBe(2);
    expect(detected.creditColumn).toBe(3);
    expect(detected.balanceColumn).toBe(4);
  });

  it("parses South African and international amount formats into exact integer cents", () => {
    expect(parseStatementAmountCents("-125.50")).toBe(-12550);
    expect(parseStatementAmountCents("R 1,250.00")).toBe(125000);
    expect(parseStatementAmountCents("1 250.00 Cr")).toBe(125000);
    expect(parseStatementAmountCents("250.50 Dr")).toBe(-25050);
    expect(parseStatementAmountCents("(45.00)")).toBe(-4500);
    expect(parseStatementAmountCents("89.99-")).toBe(-8999);
    expect(parseStatementAmountCents("ZAR 500,25")).toBe(50025);
    expect(parseStatementAmountCents("not-a-number")).toBeNull();
  });

  it("parses SA and ISO date formats including DD MMM with fallback year", () => {
    expect(parseStatementDate("2026-03-19")).toBe("2026-03-19");
    expect(parseStatementDate("2026/03/19")).toBe("2026-03-19");
    expect(parseStatementDate("19/03/2026")).toBe("2026-03-19");
    expect(parseStatementDate("19 Aug 2024")).toBe("2024-08-19");
    expect(parseStatementDate("19 Aug", 2025)).toBe("2025-08-19");
    expect(parseStatementDate("31/02/2026")).toBeNull();
  });

  it("auto-categorizes South African and international merchants with General fallback", () => {
    expect(categorizeTransactionDescription("CHECKERS SIXTY60")).toBe("Groceries");
    expect(categorizeTransactionDescription("UBER TRIP JOHANNESBURG")).toBe("Transportation");
    expect(categorizeTransactionDescription("NETFLIX.COM MONTHLY")).toBe("Entertainment");
    expect(categorizeTransactionDescription("ESKOM PREPAID ELEC")).toBe("Bills");
    expect(categorizeTransactionDescription("CLICKS PHARMACY")).toBe("Personal Care");
    expect(categorizeTransactionDescription("TAKEALOT.COM ORDER")).toBe("Shopping");
    expect(categorizeTransactionDescription("RANDOM VENDOR XYZ")).toBe("General");
  });

  it("parses South African bank PDF statement text lines and extracts latest balance", () => {
    const saPdfText = [
      "FNB Gold Cheque Account",
      "Statement Period: 01 Aug 2025 - 31 Aug 2025",
      "Date  Description  Amount  Balance",
      "01 Aug  Opening Balance  5,000.00",
      "02 Aug  POS Purchase CHECKERS HYPER  250.50 Dr  4,749.50",
      "05 Aug  SALARY DEPOSIT ACME PTY LTD  25,000.00 Cr  29,749.50",
      "12/08/2025  UBER TRIP CAPE TOWN  -85.00  29,664.50",
      "Page 1 of 2",
      "31 Aug  Closing Balance  29,664.50",
    ].join("\n");

    const parsed = parsePdfStatementLines(saPdfText, 2026);
    expect(parsed.rows).toHaveLength(3);
    expect(parsed.rows[0]).toMatchObject({
      dateYmd: "2025-08-02",
      description: "POS Purchase CHECKERS HYPER",
      amountCents: -25050,
      balanceCents: 474950,
      suggestedCategory: "Groceries",
    });
    expect(parsed.rows[1]).toMatchObject({
      dateYmd: "2025-08-05",
      description: "SALARY DEPOSIT ACME PTY LTD",
      amountCents: 2500000,
      balanceCents: 2974950,
    });
    expect(parsed.rows[2]).toMatchObject({
      dateYmd: "2025-08-12",
      description: "UBER TRIP CAPE TOWN",
      amountCents: -8500,
      balanceCents: 2966450,
      suggestedCategory: "Transportation",
    });
    expect(parsed.latestBalanceCents).toBe(2966450);
  });

  it("generates deterministic format-agnostic fingerprints with occurrence indices", () => {
    const fp1 = computeStatementFingerprint({
      dateYmd: "2026-03-01",
      description: "  Vida E  Caffe ",
      amountCents: -4500,
      occurrenceIndex: 0,
    });
    const fp1Again = computeStatementFingerprint({
      dateYmd: "2026-03-01",
      description: "vida e caffe",
      amountCents: -4500,
      occurrenceIndex: 0,
    });
    const fp2 = computeStatementFingerprint({
      dateYmd: "2026-03-01",
      description: "vida e caffe",
      amountCents: -4500,
      occurrenceIndex: 1,
    });

    expect(fp1).toMatch(/^stmt:[0-9a-f]{32}$/);
    expect(fp1).toBe(fp1Again);
    expect(fp1).not.toBe(fp2);
  });

  it("strips embedded dates and timestamps from statement descriptions while preserving merchant names", () => {
    expect(
      sanitizeStatementDescription("02/03/2026 POS Purchase CHECKERS HYPER 19/08/2025"),
    ).toBe("POS Purchase CHECKERS HYPER");
    expect(
      sanitizeStatementDescription("19 Aug WOOLWORTHS SANDTON 19 Aug 2025"),
    ).toBe("WOOLWORTHS SANDTON");
    expect(
      sanitizeStatementDescription("UBER TRIP 2025-08-12 14:23:11"),
    ).toBe("UBER TRIP");
    expect(
      sanitizeStatementDescription("Checkers Sixty60 - 24/7 Delivery"),
    ).toBe("Checkers Sixty60 - 24/7 Delivery");
  });
});
