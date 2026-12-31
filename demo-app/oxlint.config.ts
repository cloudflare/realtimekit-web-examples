import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  // Types are checked by `pnpm typecheck`.
  options: { typeAware: true, typeCheck: false },
  ignorePatterns: [
    ...cloudflare.ignorePatterns,
    ".react-router/**",
    ".wrangler/**",
    "build/**",
    "worker-configuration.d.ts",
  ],
  rules: {
    // This project writes `T[]`.
    "typescript/array-type": ["error", { default: "array" }],

    // Rules this project already enforced that are not in the preset.
    // Oxlint ignores a `_` prefix by default. `^$` matches no name, so those are reported too.
    "eslint/no-unused-vars": [
      "error",
      { args: "after-used", argsIgnorePattern: "^$", varsIgnorePattern: "^$" },
    ],
    "react/only-export-components": ["error", { allowConstantExport: true }],
    "typescript/no-namespace": "error",
    "typescript/no-this-alias": "error",

    // Style only.
    "eslint/curly": "off",
    "import/consistent-type-specifier-style": "off",
    "unicorn/consistent-function-scoping": "off",
    "unicorn/prefer-string-replace-all": "off",

    // The gallery lists, API responses and React Router action context are typed as `any` or asserted.
    "quality/no-chained-type-assertions": "off",
    "typescript/no-unsafe-argument": "off",
    "typescript/no-unsafe-assignment": "off",
    "typescript/no-unsafe-call": "off",
    "typescript/no-unsafe-member-access": "off",
    "typescript/no-unsafe-return": "off",
    "typescript/no-unsafe-type-assertion": "off",

    // Depends on the TypeScript version, and the linter uses a newer one than this project.
    "typescript/no-unnecessary-type-assertion": "off",

    // Existing effects copy the URL into state on purpose.
    "react/set-state-in-effect": "off",

    // Browsers already treat `target="_blank"` as `noopener`, and the links go to Cloudflare pages.
    "react/jsx-no-target-blank": "off",
  },
});
