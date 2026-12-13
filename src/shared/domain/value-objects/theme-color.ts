import { ValidationError } from "../errors/validation.error";

export const THEME_COLOR_CATALOG = Object.freeze([
  Object.freeze({ name: "Green", cssToken: "--green", hex: "#277c78" }),
  Object.freeze({ name: "Yellow", cssToken: "--yellow", hex: "#f2cdac" }),
  Object.freeze({ name: "Cyan", cssToken: "--cyan", hex: "#82c9d7" }),
  Object.freeze({ name: "Navy", cssToken: "--navy", hex: "#626070" }),
  Object.freeze({ name: "Red", cssToken: "--red", hex: "#c94736" }),
  Object.freeze({ name: "Purple", cssToken: "--purple", hex: "#826cb0" }),
  Object.freeze({ name: "Pink", cssToken: "--pink", hex: "#af81ba" }),
  Object.freeze({ name: "Turquoise", cssToken: "--turquoise", hex: "#597c7c" }),
  Object.freeze({ name: "Brown", cssToken: "--brown", hex: "#93674f" }),
  Object.freeze({ name: "Magenta", cssToken: "--magenta", hex: "#934f6f" }),
  Object.freeze({ name: "Blue", cssToken: "--blue", hex: "#3f82b2" }),
  Object.freeze({ name: "Navy Grey", cssToken: "--navy-grey", hex: "#97a0ac" }),
  Object.freeze({
    name: "Army Green",
    cssToken: "--army-green",
    hex: "#7f9161",
  }),
  Object.freeze({ name: "Gold", cssToken: "--gold", hex: "#cab361" }),
  Object.freeze({ name: "Orange", cssToken: "--orange", hex: "#be6c49" }),
] as const);

export type ThemeColorDefinition = (typeof THEME_COLOR_CATALOG)[number];
export type ThemeColorName = ThemeColorDefinition["name"];
export type ThemeColorCssToken = ThemeColorDefinition["cssToken"];
export type ThemeColorHex = ThemeColorDefinition["hex"];

export class ThemeColor {
  readonly name: ThemeColorName;
  readonly cssToken: ThemeColorCssToken;
  readonly hex: ThemeColorHex;

  private static readonly BY_HEX: ReadonlyMap<string, ThemeColor> = new Map(
    THEME_COLOR_CATALOG.map((def) => [def.hex, new ThemeColor(def)]),
  );

  private static readonly BY_NAME: ReadonlyMap<string, ThemeColor> = new Map(
    THEME_COLOR_CATALOG.map((def) => [
      def.name,
      ThemeColor.BY_HEX.get(def.hex)!,
    ]),
  );

  private static readonly ALL_COLORS: readonly ThemeColor[] = Object.freeze(
    THEME_COLOR_CATALOG.map((def) => ThemeColor.BY_HEX.get(def.hex)!),
  );

  private constructor(definition: ThemeColorDefinition) {
    this.name = definition.name;
    this.cssToken = definition.cssToken;
    this.hex = definition.hex;
    Object.freeze(this);
  }

  static fromHex(hex: string): ThemeColor {
    const normalized = hex.trim().toLowerCase();
    const match = ThemeColor.BY_HEX.get(normalized);

    if (!match) {
      throw new ValidationError(
        `Invalid theme color hex: "${hex}".`,
        { theme: `Unsupported theme color "${hex}".` },
        { received: hex },
      );
    }

    return match;
  }

  static fromName(name: string): ThemeColor {
    const normalized = name.trim();
    const match = ThemeColor.BY_NAME.get(normalized);

    if (!match) {
      throw new ValidationError(
        `Invalid theme color name: "${name}".`,
        { theme: `Unsupported theme color "${name}".` },
        { received: name },
      );
    }

    return match;
  }

  static isValidHex(hex: string): boolean {
    return ThemeColor.BY_HEX.has(hex.trim().toLowerCase());
  }

  static all(): readonly ThemeColor[] {
    return ThemeColor.ALL_COLORS;
  }

  equals(other: ThemeColor): boolean {
    return this.hex === other.hex;
  }

  toString(): ThemeColorHex {
    return this.hex;
  }
}
