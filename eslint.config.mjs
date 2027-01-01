import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Clean Architecture & DDD boundary enforcement
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: {
      boundaries,
    },
    settings: {
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
        },
      },
      "boundaries/include": ["src/**/*.{ts,tsx}"],
      "boundaries/elements": [
        // Shared Kernel & shared presentation
        { type: "shared-domain", pattern: "src/shared/domain" },
        { type: "shared-application", pattern: "src/shared/application" },
        { type: "shared-presentation", pattern: "src/shared/presentation" },
        { type: "shared-tests", pattern: "src/shared/tests" },

        // Feature layers (capture feature name for same-feature rules)
        {
          type: "feature-domain",
          pattern: "src/features/*/domain",
          capture: ["feature"],
        },
        {
          type: "feature-application",
          pattern: "src/features/*/application",
          capture: ["feature"],
        },
        {
          type: "feature-infrastructure",
          pattern: "src/features/*/infrastructure",
          capture: ["feature"],
        },
        {
          type: "feature-presentation",
          pattern: "src/features/*/presentation",
          capture: ["feature"],
        },
        {
          type: "feature-test-fakes",
          pattern: "src/features/*/tests/fakes",
          capture: ["feature"],
        },
        {
          type: "feature-tests",
          pattern: "src/features/*/tests",
          capture: ["feature"],
        },

        // Cross-cutting infrastructure & Next.js App Router
        { type: "infra-core", pattern: "src/infrastructure" },
        { type: "app", pattern: "src/app" },
      ],
      "boundaries/files": [
        { category: "container", pattern: "src/infrastructure/container.ts" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            // Shared Kernel
            {
              from: { element: { type: "shared-domain" } },
              allow: { to: { element: { type: "shared-domain" } } },
            },
            {
              from: { element: { type: "shared-application" } },
              allow: { to: { element: { type: ["shared-domain", "shared-application"] } } },
            },
            {
              from: { element: { type: "shared-presentation" } },
              allow: { to: { element: { type: ["shared-domain", "shared-presentation"] } } },
            },
            {
              from: { element: { type: "shared-tests" } },
              allow: {
                to: {
                  element: {
                    type: ["shared-domain", "shared-application", "shared-presentation", "shared-tests"],
                  },
                },
              },
            },

            // Domain: shared-domain + own domain only
            {
              from: { element: { type: "feature-domain" } },
              allow: {
                to: {
                  element: [
                    { type: "shared-domain" },
                    {
                      type: "feature-domain",
                      captured: { feature: "{{ from.element.captured.feature }}" },
                    },
                  ],
                },
              },
            },

            // Application: shared kernel + own domain/application
            {
              from: { element: { type: "feature-application" } },
              allow: {
                to: {
                  element: [
                    { type: ["shared-domain", "shared-application"] },
                    {
                      type: ["feature-domain", "feature-application"],
                      captured: { feature: "{{ from.element.captured.feature }}" },
                    },
                  ],
                },
              },
            },

            // Explicit cross-feature contracts (ports/domain only — never infrastructure)
            {
              from: {
                element: {
                  type: "feature-application",
                  captured: { feature: ["pots", "transactions"] },
                },
              },
              allow: {
                to: { element: { type: "feature-domain", captured: { feature: "balance" } } },
              },
            },
            {
              from: {
                element: {
                  type: "feature-application",
                  captured: { feature: ["budgets", "recurring-bills", "pots"] },
                },
              },
              allow: {
                to: { element: { type: "feature-domain", captured: { feature: "transactions" } } },
              },
            },
            {
              from: {
                element: {
                  type: "feature-application",
                  captured: { feature: "transactions" },
                },
              },
              allow: {
                to: { element: { type: "feature-domain", captured: { feature: "pots" } } },
              },
            },
            {
              from: {
                element: {
                  type: "feature-application",
                  captured: { feature: "engagement" },
                },
              },
              allow: {
                to: {
                  element: {
                    type: "feature-domain",
                    captured: {
                      feature: [
                        "transactions",
                        "budgets",
                        "pots",
                        "recurring-bills",
                      ],
                    },
                  },
                },
              },
            },
            {
              from: { element: { type: "feature-application", captured: { feature: "overview" } } },
              allow: {
                to: { element: { type: ["feature-domain", "feature-application"] } },
              },
            },

            // Shared infrastructure (DB client, Drizzle schema, UnitOfWork, seeders)
            {
              from: { element: { type: "infra-core" } },
              allow: {
                to: {
                  element: {
                    type: ["shared-domain", "shared-application", "infra-core"],
                  },
                },
              },
            },

            // Feature infrastructure: implements domain/application ports using shared infra
            {
              from: { element: { type: "feature-infrastructure" } },
              allow: {
                to: {
                  element: [
                    { type: ["shared-domain", "shared-application", "infra-core"] },
                    {
                      type: ["feature-domain", "feature-application", "feature-infrastructure"],
                      captured: { feature: "{{ from.element.captured.feature }}" },
                    },
                  ],
                },
              },
            },

            // Composition root wires repositories and adapters into use cases
            {
              from: { file: { categories: "container" } },
              allow: {
                to: {
                  element: {
                    type: [
                      "shared-domain",
                      "shared-application",
                      "infra-core",
                      "feature-domain",
                      "feature-application",
                      "feature-infrastructure",
                    ],
                  },
                },
              },
            },

            // Presentation: UI & Server Actions call Use Cases via container (never infrastructure)
            {
              from: { element: { type: "feature-presentation" } },
              allow: [
                { to: { file: { categories: "container" } } },
                {
                  to: {
                    element: [
                      { type: ["shared-domain", "shared-presentation"] },
                      {
                        type: ["feature-domain", "feature-application", "feature-presentation"],
                        captured: { feature: "{{ from.element.captured.feature }}" },
                      },
                    ],
                  },
                },
              ],
            },

            // Next.js App Router: pages render presentation & call use cases via container
            {
              from: { element: { type: "app" } },
              allow: [
                { to: { file: { categories: "container" } } },
                {
                  to: {
                    element: {
                      type: [
                        "shared-domain",
                        "shared-presentation",
                        "feature-presentation",
                        "feature-application",
                        "app",
                      ],
                    },
                  },
                },
              ],
            },

            // Feature test fakes: implement domain/application ports for tests
            {
              from: { element: { type: "feature-test-fakes" } },
              allow: {
                to: {
                  element: [
                    { type: ["shared-domain", "shared-application", "shared-tests"] },
                    {
                      type: ["feature-domain", "feature-application", "feature-test-fakes"],
                      captured: { feature: "{{ from.element.captured.feature }}" },
                    },
                  ],
                },
              },
            },

            // Feature tests: own feature layers + shared & peer test fakes/domain ports
            {
              from: { element: { type: "feature-tests" } },
              allow: {
                to: {
                  element: [
                    {
                      type: [
                        "shared-domain",
                        "shared-application",
                        "shared-presentation",
                        "shared-tests",
                        "infra-core",
                        "feature-test-fakes",
                        "feature-domain",
                      ],
                    },
                    {
                      type: [
                        "feature-application",
                        "feature-infrastructure",
                        "feature-presentation",
                        "feature-tests",
                      ],
                      captured: { feature: "{{ from.element.captured.feature }}" },
                    },
                  ],
                },
              },
            },
          ],
        },
      ],
    },
  },

  // Keep frameworks, UI, validation libraries, and Drizzle ORM out of Domain & Application layers
  {
    files: [
      "src/shared/domain/**/*.{ts,tsx}",
      "src/shared/application/**/*.{ts,tsx}",
      "src/features/*/domain/**/*.{ts,tsx}",
      "src/features/*/application/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react", message: "Domain/Application layers must remain React-free." },
            { name: "react-dom", message: "Domain/Application layers must remain React-free." },
            { name: "drizzle-orm", message: "Drizzle ORM belongs in infrastructure/ only." },
            { name: "drizzle-kit", message: "Drizzle Kit belongs in infrastructure/ only." },
            { name: "pg", message: "Database drivers belong in infrastructure/ only." },
            { name: "postgres", message: "Database drivers belong in infrastructure/ only." },
            {
              name: "@neondatabase/serverless",
              message: "Database drivers belong in infrastructure/ only.",
            },
            {
              name: "zod",
              message: "Use Zod at presentation/ boundaries; enforce invariants via Value Objects.",
            },
            { name: "better-auth", message: "Auth libraries belong in infrastructure/ only." },
            { name: "next-auth", message: "Auth libraries belong in infrastructure/ only." },
          ],
          patterns: [
            { group: ["next", "next/*"], message: "Domain/Application layers must remain Next.js-free." },
            { group: ["drizzle-orm/*"], message: "Drizzle ORM belongs in infrastructure/ only." },
            { group: ["drizzle-kit/*"], message: "Drizzle Kit belongs in infrastructure/ only." },
            { group: ["better-auth/*"], message: "Auth libraries belong in infrastructure/ only." },
            { group: ["next-auth/*"], message: "Auth libraries belong in infrastructure/ only." },
          ],
        },
      ],
    },
  },

  // Prevent Presentation & App Router from querying Drizzle ORM directly
  {
    files: [
      "src/app/**/*.{ts,tsx}",
      "src/shared/presentation/**/*.{ts,tsx}",
      "src/features/*/presentation/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "drizzle-orm",
              message: "Query data through Application Use Cases, not Drizzle ORM directly.",
            },
            { name: "pg", message: "Database drivers belong in infrastructure/ only." },
            { name: "postgres", message: "Database drivers belong in infrastructure/ only." },
            {
              name: "@neondatabase/serverless",
              message: "Database drivers belong in infrastructure/ only.",
            },
          ],
          patterns: [
            {
              group: ["drizzle-orm/*"],
              message: "Query data through Application Use Cases, not Drizzle ORM directly.",
            },
          ],
        },
      ],
    },
  },

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
