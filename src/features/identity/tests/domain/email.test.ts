import { describe, expect, it } from "vitest";
import { ValidationError } from "@/shared/domain";
import { Email } from "@/features/identity/domain";

describe("Email", () => {
  it("trims and lowercases valid email addresses", () => {
    const email = Email.create("  User.Name+Tag@Example.COM  ");
    expect(email.value).toBe("user.name+tag@example.com");
    expect(email.toString()).toBe("user.name+tag@example.com");
  });

  it("compares equality using normalized lowercase values", () => {
    const a = Email.create("Alex@Finance.App");
    const b = Email.create("alex@finance.app");
    const c = Email.create("other@finance.app");

    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });

  it("rejects empty or malformed email strings with ValidationError", () => {
    for (const invalid of ["", "   ", "not-an-email", "a@b", "@example.com", "a b@example.com"]) {
      expect(() => Email.create(invalid)).toThrow(ValidationError);
    }
  });
});
