import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default function config(tsconfigRootDir) {
  return tseslint.config(
    { ignores: ['dist/**', 'coverage/**', '*.mjs', '*.js'] },
    js.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked,
    {
      languageOptions: { parserOptions: { project: './tsconfig.json', tsconfigRootDir } },
      rules: { '@typescript-eslint/no-explicit-any': 'error' },
    },
  );
}
