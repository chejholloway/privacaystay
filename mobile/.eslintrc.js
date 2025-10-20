module.exports = {
  root: true,
  ignorePatterns: [
    'node_modules/',
    'dist/',
    'build/',
    '*.d.ts',
    'coverage/',
    'e2e/reports/',
    'e2e/logs/',
    'e2e/screenshots/',
    'e2e/**/*', // Exclude entire e2e directory from main linting
    '.eslintrc.js', // Don't lint the ESLint config itself
    'e2e/.eslintrc.js', // Don't lint the E2E ESLint config
  ],
  extends: ['@react-native/eslint-config'],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2021,
    sourceType: 'module',
    ecmaFeatures: {
      jsx: true,
    },
    // Don't use project-based parsing to avoid conflicts with config files
  },
  plugins: ['@typescript-eslint'],
  env: {
    'react-native/react-native': true,
    es6: true,
    node: true,
    jest: true,
  },
  rules: {
    // TypeScript specific rules (without project-based parsing)
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/no-non-null-assertion': 'warn',

    // React rules
    'react/react-in-jsx-scope': 'off', // Not needed with React 17+
    'react/prop-types': 'off', // Using TypeScript for prop validation
    'react/display-name': 'off', // Not needed for functional components

    // General rules
    'no-console': 'off', // Using react-native-logs instead
    'no-unused-vars': 'off', // Using @typescript-eslint/no-unused-vars
    'no-undef': 'off', // TypeScript handles this

    // Code quality
    eqeqeq: ['error', 'always'],
    curly: ['error', 'all'],
    'no-duplicate-imports': 'error',
    'prefer-template': 'error',
  },
  settings: {
    react: {
      version: 'detect',
    },
  },
};
