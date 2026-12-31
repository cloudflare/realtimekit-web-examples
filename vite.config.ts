import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";

// Vite+ only lints the gallery and formats the example directories. The gallery and the examples
// build with their own tools.
export default defineConfig({
  // Many example files are not formatted yet, and the gallery has no formatter.
  check: { fmt: false },
  fmt: {
    printWidth: 80,
    singleQuote: true,
    trailingComma: "es5",
    proseWrap: "always",
    sortPackageJson: false,
    ignorePatterns: [
      "/*.*",
      "/.github/**",
      "demo-app/**",
      "recording-sdk-app-examples/**",
      // This example has its own Prettier setup.
      "react-examples/examples/chat-widget/**",
    ],
    overrides: [
      { files: ["**/*.jsonc"], options: { trailingComma: "none" } },
      // The .editorconfig files in these examples turn off the line length for Markdown.
      {
        files: ["angular-examples/examples/**/*.md"],
        options: { proseWrap: "preserve" },
      },
    ],
  },
  lint: {
    extends: [cloudflare],
    env: cloudflare.env,
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      // Only the gallery is linted. The examples keep their own setup.
      "/*.*",
      "{angular,html,react,recording-sdk-app}-examples/**",
      "demo-app/.react-router/**",
      "demo-app/.wrangler/**",
      "demo-app/build/**",
      "demo-app/worker-configuration.d.ts",
    ],
    options: { typeAware: true, typeCheck: true },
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
  },
});
