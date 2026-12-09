import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// UI와 console-api Worker를 하나의 Worker로 묶는다.
// 로컬 상태(R2 등)는 shop과 console이 같은 경로를 공유한다.
export default defineConfig({
  server: { port: 5174, strictPort: true },
  plugins: [
    react(),
    cloudflare({
      configPath: "../../backend/console-api/wrangler.jsonc",
      persistState: { path: "../../../.wrangler-state" },
    }),
  ],
});
