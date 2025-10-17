module.exports = {
  root: true,
  ignorePatterns: ['node_modules/', 'dist/', 'build/', '*.d.ts'],
  overrides: [
    {
      // Handle JavaScript files
      files: ['**/*.js', '**/*.jsx'],
      extends: ['eslint:recommended'],
      parser: '@babel/eslint-parser',
      parserOptions: {
        ecmaVersion: 2021,
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
        requireConfigFile: false,
        babelOptions: {
          presets: ['babel-preset-expo'],
        },
      },
      env: {
        es6: true,
        node: true,
        jest: true,
      },
      rules: {
        'no-console': 'off',
        'no-unused-vars': 'off',
        'no-undef': 'off',
      },
    },
    {
      // Skip TypeScript files entirely to avoid parsing errors
      files: ['**/*.ts', '**/*.tsx'],
      rules: {},
    },
  ],
};
