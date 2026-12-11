import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default [
  {
    ...playwright.configs['flat/recommended'],
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser, sourceType: 'module' },
    // Formatting only; it says nothing about test correctness.
    rules: { ...playwright.configs['flat/recommended'].rules, 'playwright/consistent-spacing-between-blocks': 'off' },
  },
];
