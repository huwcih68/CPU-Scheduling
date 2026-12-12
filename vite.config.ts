import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  server: {
    watch: { ignored: ["**/.taste-skill/**", "**/.100x/**"] },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (
            id.includes("recharts") ||
            id.includes("d3-") ||
            id.includes("victory") ||
            id.includes("lodash")
          )
            return "charts";
          if (id.includes("motion")) return "motion";
          if (id.includes("react")) return "react-vendor";
        },
      },
    },
  },
});
