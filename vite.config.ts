import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative asset paths so the dist folder works on any static host,
// including GitHub project pages, without a server rewrite.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { chunkSizeWarningLimit: 900 },
});
