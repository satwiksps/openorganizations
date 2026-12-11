import {defineConfig} from '@playwright/test'
import {fileURLToPath} from 'node:url'

const baseURL = 'http://127.0.0.1:9175'

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.mjs',
  outputDir: '../../test-results',
  workers: 2,
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: 'retain-on-failure',
  },
  projects: [
    {name: 'desktop', use: {viewport: {width: 1366, height: 900}}},
    {name: 'mobile', use: {viewport: {width: 390, height: 844}, hasTouch: true}},
  ],
  webServer: {
    command: 'node node_modules/gatsby/cli.js serve -H 127.0.0.1 -p 9175',
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    url: baseURL,
    timeout: 60000,
  },
})
