import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules", "**/dist", "**/generated", "frontend"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["backend/**/*.ts", "shared/**/*.ts"],
    languageOptions: { globals: globals.node },
  },
  {
    rules: {
      // Express hata yakalayıcısı 4 parametre ister; kullanılmayanlar _ ile başlar.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
);
