import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "spa-fallback",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          // Skip if it's an API call, asset, or Vite internal
          if (
            req.url?.startsWith("/@") ||
            req.url?.startsWith("/node_modules") ||
            req.url?.includes(".") ||
            req.url?.startsWith("/src")
          ) {
            return next();
          }

          // Rewrite to index.html for SPA routing
          req.url = "/index.html";
          next();
        });
      },
    },
  ],
  server: {
    port: 5174,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
  build: {
    chunkSizeWarningLimit: 5000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
