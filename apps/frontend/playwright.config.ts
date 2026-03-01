import { defineConfig } from "@playwright/test";

const webServerCommand =
  process.env.PW_WEBSERVER_CMD ?? "bun run dev --host 0.0.0.0 --port 5173";

export default defineConfig({
  testDir: "./test/e2e",
  use: {
    baseURL: "http://localhost:5173"
  },
  webServer: [
    {
      command: webServerCommand,
      cwd: ".",
      url: "http://localhost:5173",
      reuseExistingServer: true,
      timeout: 120000
    }
  ]
});
