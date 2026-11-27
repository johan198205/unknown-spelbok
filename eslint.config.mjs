import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Inledande _ markerar medvetet oanvända namn, t.ex. fält som plockas bort
    // ur ett objekt med rest-destrukturering.
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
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
    // Deno-kod (Supabase Edge Functions) — egen runtime och egna typer.
    "supabase/functions/**",
    // Genererade filer: Serwist bygger sw.js, dc-runtime bygger design/support.js.
    "public/sw.js",
    "design/support.js",
  ]),
]);

export default eslintConfig;
