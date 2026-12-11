import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  use: {
    baseURL: "http://127.0.0.1:3199",
    channel: "chrome",
    acceptDownloads: true,
    serviceWorkers: "allow",
  },
  webServer: {
    command: "npm.cmd run start -- -p 3199",
    url: "http://127.0.0.1:3199",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
