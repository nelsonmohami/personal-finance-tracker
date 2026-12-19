import { describe, expect, it } from "vitest";
import { Currency, ValidationError } from "@/shared/domain";
import { Email, User } from "@/features/identity/domain";

describe("User", () => {
  const email = Email.create("sarah@example.com");
  const createdAt = new Date("2024-08-19T14:23:11.000Z");
  const updatedAt = new Date("2024-08-19T14:23:11.000Z");

  it("defaults currency to ZAR and trims name", () => {
    const user = User.create({
      id: "user-1",
      name: "  Sarah Connor  ",
      email,
      createdAt,
      updatedAt,
    });

    expect(user.id).toBe("user-1");
    expect(user.name).toBe("Sarah Connor");
    expect(user.email.equals(email)).toBe(true);
    expect(user.currency.code).toBe("ZAR");
  });

  it("updates preferred currency and updatedAt via changeCurrency", () => {
    const user = User.create({
      id: "user-1",
      name: "Sarah Connor",
      email,
      currency: Currency.fromCode("ZAR"),
      createdAt,
      updatedAt,
    });

    const nextDate = new Date("2024-08-20T10:00:00.000Z");
    user.changeCurrency(Currency.fromCode("USD"), nextDate);

    expect(user.currency.code).toBe("USD");
    expect(user.updatedAt.toISOString()).toBe(nextDate.toISOString());
  });

  it("clones timestamps defensively and rejects blank identifiers/names or invalid dates", () => {
    const d1 = new Date("2024-08-19T14:23:11.000Z");
    const user = User.create({
      id: "user-1",
      name: "Sarah",
      email,
      createdAt: d1,
      updatedAt: d1,
    });

    d1.setUTCFullYear(2030);
    expect(user.createdAt.toISOString()).toBe("2024-08-19T14:23:11.000Z");
    user.updatedAt.setUTCFullYear(2031);
    expect(user.updatedAt.toISOString()).toBe("2024-08-19T14:23:11.000Z");

    expect(() =>
      User.create({
        id: "   ",
        name: "Sarah",
        email,
        createdAt,
        updatedAt,
      }),
    ).toThrow(ValidationError);

    expect(() =>
      User.create({
        id: "user-1",
        name: "   ",
        email,
        createdAt,
        updatedAt,
      }),
    ).toThrow(ValidationError);

    expect(() =>
      User.create({
        id: "user-1",
        name: "Sarah",
        email,
        createdAt: new Date("invalid"),
        updatedAt,
      }),
    ).toThrow(ValidationError);

    expect(() =>
      user.changeCurrency(Currency.fromCode("EUR"), new Date("invalid")),
    ).toThrow(ValidationError);
  });

  it("renames user within 60 characters and updates avatar image", () => {
    const user = User.create({
      id: "user-1",
      name: "Sarah Connor",
      email,
      createdAt,
      updatedAt,
    });

    const nextDate = new Date("2024-08-21T09:00:00.000Z");
    user.rename("  Sarah J. Connor  ", nextDate);
    user.changeImage("preset:#277c78", nextDate);

    expect(user.name).toBe("Sarah J. Connor");
    expect(user.image).toBe("preset:#277c78");
    expect(user.updatedAt.toISOString()).toBe(nextDate.toISOString());

    user.changeImage("   ", nextDate);
    expect(user.image).toBeNull();

    expect(() => user.rename("a".repeat(61), nextDate)).toThrow(ValidationError);
    expect(() => user.rename("   ", nextDate)).toThrow(ValidationError);
  });
});
