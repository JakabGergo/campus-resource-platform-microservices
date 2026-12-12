import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import federation from "@originjs/vite-plugin-federation";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    federation({
      name: "resources",
      filename: "remoteEntry.js",
      exposes: { "./App": "./src/App.tsx" },
      shared: ["react", "react-dom"],
    }),
  ],
  server: { host: true, port: 5175, cors: true },
  build: { target: "esnext" },
});
