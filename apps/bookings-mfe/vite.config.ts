import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import federation from "@originjs/vite-plugin-federation";
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    federation({
      name: "bookings",
      filename: "remoteEntry.js",
      exposes: { "./App": "./src/App.tsx" },
      shared: ["react", "react-dom", "react-router-dom"],
    }),
  ],
  server: { host: true, port: 5176, cors: true },
  build: { target: "esnext" },
});
