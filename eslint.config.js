import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules", "**/dist", "**/generated"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["backend/**/*.ts", "shared/**/*.ts"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["frontend/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite()],
    languageOptions: { globals: globals.browser },
  },
  {
    // shadcn bileşenleri bileşenin yanında varyant sabitlerini de dışa aktarır (buttonVariants gibi).
    files: ["frontend/src/components/ui/**/*.tsx"],
    rules: { "react-refresh/only-export-components": "off" },
  },
  {
    // Vite ayar dosyası Node'da çalışır.
    files: ["frontend/vite.config.ts"],
    languageOptions: { globals: globals.node },
  },
  {
    // Final raporunun ekran görüntüsü ve şekil betikleri Node'da çalışır; sayfa içinde
    // çalışan parçalar tarayıcı nesnelerini (document, window) kullanır.
    files: ["docs/report/_araclar/**/*.mjs"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // Final sunumunun slayt ve konuşma metni üreticileri (CommonJS, Node).
    files: ["docs/sunum/_araclar/**/*.cjs"],
    languageOptions: { sourceType: "commonjs", globals: globals.node },
    rules: { "@typescript-eslint/no-require-imports": "off" },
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
