import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, minify: false, modulePreload: false },
  test: { include: ['src/**/*.test.ts', 'conformance/**/*.test.ts'] },
});
