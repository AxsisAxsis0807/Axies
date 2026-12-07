import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Extra hostnames (for example a preview proxy) are opt-in per process. Never allow all hosts.
const allowedHosts = (process.env.VITE_ALLOWED_HOSTS ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'axies-static-security-policy',
      apply: 'build',
      transformIndexHtml() {
        // Build-only fallback for static hosts. HTTP headers are still required
        // for frame-ancestors, HSTS and Permissions-Policy.
        return [
          { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: [
            "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'",
            "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-src 'none'",
            "worker-src 'self'",
          ].join('; ') }, injectTo: 'head-prepend' },
          { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head' },
        ];
      },
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    ...(allowedHosts.length > 0 ? { allowedHosts } : {}),
  },
  preview: {
    host: '0.0.0.0',
    ...(allowedHosts.length > 0 ? { allowedHosts } : {}),
  },
  build: {
    target: 'es2020',
    sourcemap: false,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    css: false,
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
});
