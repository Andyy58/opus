// Vitest shares Astro's Vite config (so `@/` resolves the same way); tests run in Node with no DOM
// (ARCHITECTURE.md § Testing).
/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tools/**/*.test.ts', 'netlify/**/*.test.ts'],
  },
});
