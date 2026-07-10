import js from "@eslint/js";
import tseslint from "typescript-eslint";

/**
 * Shared flat ESLint config.
 *
 * Enforces the constitution's non-negotiable money rule (RNF-11): monetary
 * amounts MUST NOT be typed as `number`/`float`. We flag any property whose
 * name looks monetary and is annotated as `number`, and ban `parseFloat`,
 * which silently produces binary floats from money strings.
 */
export const moneyRules = {
  "no-restricted-syntax": [
    "error",
    {
      selector:
        "TSPropertySignature[key.name=/(amount|balance|total|price|monto|saldo|importe|subtotal)/i] > TSTypeAnnotation > TSNumberKeyword",
      message:
        "Los montos monetarios NO pueden ser 'number' (RNF-11 / Constitución). Usá Decimal o string decimal.",
    },
    {
      selector:
        "TSPropertyDefinition[key.name=/(amount|balance|total|price|monto|saldo|importe|subtotal)/i] > TSTypeAnnotation > TSNumberKeyword",
      message:
        "Los montos monetarios NO pueden ser 'number' (RNF-11 / Constitución). Usá Decimal o string decimal.",
    },
    {
      selector: "CallExpression[callee.name='parseFloat']",
      message:
        "parseFloat introduce coma flotante (RNF-11). Usá Decimal para montos.",
    },
  ],
};

export default tseslint.config(
  {
    ignores: ["**/dist/**", "**/build/**", "**/.next/**", "**/coverage/**", "**/node_modules/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      ...moneyRules,
    },
  },
);
