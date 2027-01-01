import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import type { Database } from "@/infrastructure/db/client";
import { accounts, sessions, users, verifications } from "@/infrastructure/db/schema";

export interface CreateBetterAuthOptions {
  readonly env?: Readonly<Record<string, string | undefined>>;
  readonly onOAuthAccountCreated?: (userId: string) => Promise<void>;
}

export function isGoogleAuthConfigured(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  return Boolean(clientId && clientSecret);
}

export function createBetterAuth(
  db: Database,
  options: CreateBetterAuthOptions = {},
) {
  const env = options.env ?? process.env;
  const googleEnabled = isGoogleAuthConfigured(env);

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
    ...(googleEnabled
      ? {
          socialProviders: {
            google: {
              clientId: env.GOOGLE_CLIENT_ID!.trim(),
              clientSecret: env.GOOGLE_CLIENT_SECRET!.trim(),
            },
          },
          account: {
            accountLinking: {
              enabled: true,
              trustedProviders: ["google"],
            },
          },
        }
      : {}),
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
    ...(options.onOAuthAccountCreated
      ? {
          databaseHooks: {
            account: {
              create: {
                after: async (account) => {
                  if (account.providerId !== "credential" && account.userId) {
                    await options.onOAuthAccountCreated?.(account.userId);
                  }
                },
              },
            },
          },
        }
      : {}),
    session: {
      cookieCache: {
        enabled: false,
      },
    },
    plugins: [nextCookies()],
  });
}

export type BetterAuthInstance = ReturnType<typeof createBetterAuth>;
