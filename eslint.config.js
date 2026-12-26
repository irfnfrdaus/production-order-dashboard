import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import vue from 'eslint-plugin-vue';
import globals from 'globals';

export default [
  { ignores: ['**/dist/', '**/node_modules/'] },
  js.configs.recommended,
  ...vue.configs['flat/recommended'],
  prettier, // turns off rules that would conflict with Prettier's formatting
  {
    files: ['backend/**/*.js', '*.config.js', 'frontend/vite.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['frontend/{src,tests}/**/*.{js,vue}'],
    languageOptions: { globals: globals.browser },
  },
  {
    // A leading underscore marks a parameter that is required by position but unused.
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
];
