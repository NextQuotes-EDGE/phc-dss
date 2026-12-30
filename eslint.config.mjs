import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Portable bundle produced by `npm run build:portable`: generated output,
    // already type-checked and linted at its source.
    "dist/**",
    // Compiled copy of the standalone server inside the bundle.
    "runtime/**",
  ]),
]);

export default eslintConfig;
