import { describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain/errors";
import {
  THEME_COLOR_CATALOG,
  ThemeColor,
} from "@/shared/domain/value-objects/theme-color";

const EXPECTED_THEMES = [
  { name: "Green", cssToken: "--green", hex: "#277c78" },
  { name: "Yellow", cssToken: "--yellow", hex: "#f2cdac" },
  { name: "Cyan", cssToken: "--cyan", hex: "#82c9d7" },
  { name: "Navy", cssToken: "--navy", hex: "#626070" },
  { name: "Red", cssToken: "--red", hex: "#c94736" },
  { name: "Purple", cssToken: "--purple", hex: "#826cb0" },
  { name: "Pink", cssToken: "--pink", hex: "#af81ba" },
  { name: "Turquoise", cssToken: "--turquoise", hex: "#597c7c" },
  { name: "Brown", cssToken: "--brown", hex: "#93674f" },
  { name: "Magenta", cssToken: "--magenta", hex: "#934f6f" },
  { name: "Blue", cssToken: "--blue", hex: "#3f82b2" },
  { name: "Navy Grey", cssToken: "--navy-grey", hex: "#97a0ac" },
  { name: "Army Green", cssToken: "--army-green", hex: "#7f9161" },
  { name: "Gold", cssToken: "--gold", hex: "#cab361" },
  { name: "Orange", cssToken: "--orange", hex: "#be6c49" },
] as const;

describe("ThemeColor", () => {
  it("exposes all 15 canonical theme colors aligned with globals.css in exact order", () => {
    const all = ThemeColor.all();

    expect(all).toHaveLength(15);
    expect(
      all.map((color) => ({
        name: color.name,
        cssToken: color.cssToken,
        hex: color.hex,
      })),
    ).toEqual(EXPECTED_THEMES);
    expect(THEME_COLOR_CATALOG).toEqual(EXPECTED_THEMES);
    expect(Object.isFrozen(all)).toBe(true);
  });

  it("resolves theme colors by hex with case-insensitive and whitespace normalization", () => {
    const green = ThemeColor.fromHex("#277c78");
    const upperGreen = ThemeColor.fromHex(" #277C78 ");
    const armyGreen = ThemeColor.fromHex("#7F9161");

    expect(green.name).toBe("Green");
    expect(green.cssToken).toBe("--green");
    expect(green.hex).toBe("#277c78");
    expect(green.toString()).toBe("#277c78");
    expect(Object.isFrozen(green)).toBe(true);

    expect(upperGreen.equals(green)).toBe(true);
    expect(upperGreen.hex).toBe("#277c78");

    expect(armyGreen.name).toBe("Army Green");
    expect(armyGreen.cssToken).toBe("--army-green");
    expect(armyGreen.hex).toBe("#7f9161");
  });

  it("resolves theme colors by canonical name and checks equality", () => {
    const navyGrey = ThemeColor.fromName("Navy Grey");
    const trimmedArmyGreen = ThemeColor.fromName("  Army Green  ");
    const cyan = ThemeColor.fromName("Cyan");

    expect(navyGrey.hex).toBe("#97a0ac");
    expect(navyGrey.cssToken).toBe("--navy-grey");
    expect(trimmedArmyGreen.equals(ThemeColor.fromHex("#7f9161"))).toBe(true);
    expect(navyGrey.equals(cyan)).toBe(false);
  });

  it("validates hex membership via isValidHex", () => {
    expect(ThemeColor.isValidHex("#277c78")).toBe(true);
    expect(ThemeColor.isValidHex(" #277C78 ")).toBe(true);
    expect(ThemeColor.isValidHex("#000000")).toBe(false);
    expect(ThemeColor.isValidHex("277c78")).toBe(false);
    expect(ThemeColor.isValidHex("")).toBe(false);
  });

  it.each(["#000000", "#ffffff", "277c78", "green", "", "   "])(
    "rejects non-canonical hex %j with ValidationError",
    (invalidHex) => {
      expect(() => ThemeColor.fromHex(invalidHex)).toThrow(ValidationError);
    },
  );

  it.each(["Crimson", "green", "ARMY GREEN", "NavyGrey", "", "   "])(
    "rejects non-canonical theme name %j with ValidationError",
    (invalidName) => {
      expect(() => ThemeColor.fromName(invalidName)).toThrow(ValidationError);
    },
  );
});
