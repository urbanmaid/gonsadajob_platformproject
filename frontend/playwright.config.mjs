import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const server = path.resolve(root, "../server");
const python = process.env.TEST_PYTHON || path.join(server, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");

export default defineConfig({
  testDir: "./tests/browser", workers: 1, timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:3101", trace: "retain-on-failure",
    channel: process.env.TEST_BROWSER_CHANNEL || (process.platform === "win32" ? "msedge" : "chromium"),
  },
  webServer: [
    { command: `"${python}" -m uvicorn tests.browser_app:app --host 127.0.0.1 --port 8101`, cwd: server,
      url: "http://127.0.0.1:8101/health", reuseExistingServer: false },
    { command: "npm run dev -- --hostname 127.0.0.1 --port 3101", cwd: root,
      url: "http://127.0.0.1:3101", reuseExistingServer: false, timeout: 120000,
      env: { API_BASE_URL: "http://127.0.0.1:8101", NEXT_PUBLIC_SUPABASE_URL: "https://auth-test.invalid",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-public-key" } },
  ],
});
