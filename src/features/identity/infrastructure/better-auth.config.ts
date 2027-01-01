import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import type { Database } from "@/infrastructure/db/client";
import { accounts, sessions, users, verifications } from "@/infrastructure/db/schema";

export function createBetterAuth(db: Database) {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    user: {
      additionalFields: {
        currency: {
          type: "string",
          required: true,
          defaultValue: "ZAR",
          input: true,
        },
        financialMonthStartDay: {
          type: "number",
          required: true,
          defaultValue: 1,
          input: false,
        },
      },
    },
    session: {
      cookieCache: {
        enabled: false,
      },
    },
    plugins: [nextCookies()],
  });
}

export type BetterAuthInstance = ReturnType<typeof createBetterAuth>;
