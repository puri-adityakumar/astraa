import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["next/dist/server/node-environment-baseline.js"],
    include: ["lib/**/*.test.ts"],
    maxWorkers: "100%",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
