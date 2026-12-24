'use strict';

const { defineConfig } = require('@playwright/test');

const webServer = process.env.PLAYWRIGHT_SKIP_WEBSERVER === '1'
  ? undefined
  : {
      command: 'node server.cjs',
      url: 'http://127.0.0.1:3099/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
      env: {
        PORT: '3099',
        SITE_DATA_FILE: require('path').join(require('os').tmpdir(), 'betim-e2e-' + require('crypto').randomUUID() + '.json'),
        NODE_ENV: 'test', DATABASE_URL: '', SMTP_HOST: '', S3_BUCKET: '', TURNSTILE_SECRET_KEY: '', RAILWAY_ENVIRONMENT: '', FORCE_SECURE_COOKIES: '',
        ALLOW_DEMO_SEED: '1',
        JWT_SECRET: 'e2e-jwt-secret-minimo-16-chars',
        RATE_LIMIT_API_MAX: '999999', RATE_LIMIT_PUBLIC_GET_MAX: '999999', RATE_LIMIT_LOGIN_MAX: '999999', RATE_LIMIT_INSCRICAO_PUBLICA_MAX: '999999', RATE_LIMIT_FORM_PUBLICO_MAX: '999999'
      },
      gracefulShutdown: { signal: 'SIGTERM', timeout: 2000 }
    };

module.exports = defineConfig({
  testDir: 'e2e',
  timeout: 30000,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'http://127.0.0.1:3099',
    headless: true,
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {})
  },
  webServer: webServer
});
