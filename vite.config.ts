import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // Relative base so the static build also works from a sub-path (e.g. GitHub Pages project sites).
  base: "./",
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
  build: {
    target: "es2022",
    // The bundled JSON lookup tables are intentionally shipped with the app so
    // conversion is fully offline and deterministic. Keep the warning meaningful.
    chunkSizeWarningLimit: 8000,
  },
});
