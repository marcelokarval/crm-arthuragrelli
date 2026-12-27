import { defineConfig } from 'vitest/config';
import path from 'node:path';

// Gate sintético isolado: não carrega tests/setup/vitest.setup.ts nem arquivos .env.
export default defineConfig({
  root: process.cwd(),
  esbuild: { jsx: 'automatic' },
  resolve: { alias: { "@": path.resolve(process.cwd()) } },
  test: {
    include: ['scripts/agrelli-fingerprint-360-browser-fixture.test.ts', 'tests/unit/agrelli-import-fingerprint.test.mjs', 'tests/unit/agrelli-fingerprint-context.test.mjs', 'lib/agrelli/fingerprint/report.test.ts', 'lib/agrelli/fingerprint/360/*.test.ts', 'app/api/v1/acquisition/fingerprint/360/route.test.ts', 'app/app/journey/fingerprint/explorer/**/*.test.ts', 'app/app/journey/fingerprint/explorer/**/*.test.tsx', 'app/api/v1/acquisition/fingerprint/route.test.ts', 'app/app/journey/fingerprint/page.test.tsx'],
    environment: 'node',
    setupFiles: []
  }
});
