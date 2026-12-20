import js from '@eslint/js';
import html from '@html-eslint/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const codeFiles = ['**/*.{js,mjs,cjs,ts,mts,cts}'];

const testFiles = ['**/*.{spec,test}.*', '**/{test,tests,__tests__}/**'];

export default defineConfig(
  globalIgnores([
    '**/node_modules/**',
    'coverage/**',
    'dist/**',
    'release/**',
    'test-results/**',
    'playwright-report/**',
    '.cache/**',
    '.idea/**',
    'tmp/**',
  ]),
  {
    files: codeFiles,
    extends: [js.configs.recommended],
    rules: {
      'no-duplicate-imports': 'error',
      'padding-line-between-statements': [
        'error',
        { blankLine: 'never', prev: 'import', next: 'import' },
      ],
      curly: ['error', 'all'],
    },
  },
  {
    files: ['**/*.{ts,mts,cts}'],
    extends: [tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-import-type-side-effects': 'error',
    },
  },
  {
    files: ['src/**/*.{js,mjs,ts,mts}'],
    languageOptions: { globals: { ...globals.browser, chrome: 'readonly' } },
  },
  {
    files: [
      'scripts/**/*.{js,mjs,cjs}',
      'tests/**/*.{js,mjs,cjs,ts,mts,cts}',
      '*.{js,mjs,cjs,ts,mts,cts}',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    // Playwright evaluates these callbacks inside the extension's browser pages.
    files: ['scripts/screenshots.mjs'],
    languageOptions: {
      globals: { chrome: 'readonly', document: 'readonly', window: 'readonly' },
    },
  },
  {
    files: codeFiles,
    ignores: testFiles,
    extends: [prettier],
  },
  {
    files: ['src/**/*.html'],
    language: 'html/html',
    extends: [html.configs.recommended],
    rules: {
      // Keep HTML spacing intact while checking attributes and accessibility.
      'html/attrs-newline': 'off',
      'html/element-newline': 'off',
      'html/indent': 'off',
      'html/no-extra-spacing-tags': 'off',
      'html/require-closing-tags': ['error', { selfClosing: 'always' }],
      'html/require-input-label': 'error',
      'html/no-positive-tabindex': 'error',
      'html/no-nested-interactive': 'error',
      'html/no-aria-hidden-on-focusable': 'error',
    },
  },
);
