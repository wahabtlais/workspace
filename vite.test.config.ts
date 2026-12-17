import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { globSync } from "node:fs";

/* Automated tests, with no test framework added: Vite (already used for the app) compiles each
   src/**\/__tests__/*.test.ts(x) and server/**\/__tests__/*.test.ts file for Node, and Node's built-in test runner runs the output.
   `npm test` does both. Output goes to .test-dist/ (ignored by git). */

const root = import.meta.dirname;
const entries = Object.fromEntries(
  globSync("{src,server}/**/__tests__/*.test.{ts,tsx}", { cwd: root }).map((f) => [path.basename(f).replace(/\.tsx?$/, ""), path.resolve(root, f)]),
);

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(root, "src") }, dedupe: ["react", "react-dom"] },
  // Bundle the app's dependencies into each test file, so Node runs it without the app's path aliases.
  ssr: { noExternal: true },
  logLevel: "warn",
  build: {
    ssr: true,
    outDir: ".test-dist",
    emptyOutDir: true,
    minify: false,
    rolldownOptions: { input: entries, output: { entryFileNames: "[name].mjs" } },
  },
});
