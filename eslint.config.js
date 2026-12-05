import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
export default tseslint.config({ignores:['artifacts/**','dist/**','node_modules/**','.agents/**','.npm-cache/**']},js.configs.recommended,...tseslint.configs.recommended,{files:['**/*.{ts,tsx}'],languageOptions:{globals:globals.browser},plugins:{'react-hooks':reactHooks},rules:{...reactHooks.configs.recommended.rules}},{files:['scripts/**/*.{mjs,cjs}'],languageOptions:{globals:globals.node},rules:{'@typescript-eslint/no-require-imports':'off'}});
