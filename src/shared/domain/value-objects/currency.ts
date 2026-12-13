import { ValidationError } from "../errors/validation.error";

export const SUPPORTED_CURRENCY_CODES = ["ZAR", "USD", "EUR", "GBP"] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCY_CODES)[number];

export interface CurrencyMetadata {
  readonly code: CurrencyCode;
  readonly name: string;
  readonly symbol: string;
  readonly minorUnits: 2;
}

const CURRENCY_CATALOG: Readonly<Record<CurrencyCode, CurrencyMetadata>> =
  Object.freeze({
    ZAR: Object.freeze({
      code: "ZAR",
      name: "South African Rand",
      symbol: "R",
      minorUnits: 2,
    }),
    USD: Object.freeze({
      code: "USD",
      name: "US Dollar",
      symbol: "$",
      minorUnits: 2,
    }),
    EUR: Object.freeze({
      code: "EUR",
      name: "Euro",
      symbol: "€",
      minorUnits: 2,
    }),
    GBP: Object.freeze({
      code: "GBP",
      name: "British Pound",
      symbol: "£",
      minorUnits: 2,
    }),
  });

export class Currency {
  static readonly DEFAULT_CODE: CurrencyCode = "ZAR";

  readonly code: CurrencyCode;
  readonly name: string;
  readonly symbol: string;
  readonly minorUnits: 2;

  private static readonly INSTANCES: Readonly<Record<CurrencyCode, Currency>> =
    Object.freeze({
      ZAR: new Currency(CURRENCY_CATALOG.ZAR),
      USD: new Currency(CURRENCY_CATALOG.USD),
      EUR: new Currency(CURRENCY_CATALOG.EUR),
      GBP: new Currency(CURRENCY_CATALOG.GBP),
    });

  private static readonly ALL_CURRENCIES: readonly Currency[] = Object.freeze(
    SUPPORTED_CURRENCY_CODES.map((code) => Currency.INSTANCES[code]),
  );

  private constructor(metadata: CurrencyMetadata) {
    this.code = metadata.code;
    this.name = metadata.name;
    this.symbol = metadata.symbol;
    this.minorUnits = metadata.minorUnits;
    Object.freeze(this);
  }

  static default(): Currency {
    return Currency.INSTANCES[Currency.DEFAULT_CODE];
  }

  static fromCode(code: string): Currency {
    const normalized = code.trim().toUpperCase();

    if (!Currency.isSupported(normalized)) {
      throw new ValidationError(
        `Unsupported currency code: "${code}". Supported codes: ${SUPPORTED_CURRENCY_CODES.join(", ")}.`,
        {
          currency: `Unsupported currency code "${code}".`,
        },
        { received: code, supportedCodes: SUPPORTED_CURRENCY_CODES },
      );
    }

    return Currency.INSTANCES[normalized];
  }

  static isSupported(code: string): code is CurrencyCode {
    return Object.hasOwn(CURRENCY_CATALOG, code);
  }

  static all(): readonly Currency[] {
    return Currency.ALL_CURRENCIES;
  }

  equals(other: Currency): boolean {
    return this.code === other.code;
  }

  toString(): CurrencyCode {
    return this.code;
  }
}
