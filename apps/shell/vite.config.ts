import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import federation from "@originjs/vite-plugin-federation";
const docker =
  process.env.npm_lifecycle_event === "build" ||
  process.env.DOCKER_BUILD === "1";
const origin = docker ? "http://localhost:8080" : "";
const remote = (name: string, port: number) =>
  docker
    ? `${origin}/${name}/remoteEntry.js`
    : `http://localhost:${port}/assets/remoteEntry.js`;
export default defineConfig({
  plugins: [
    react(),
    federation({
      name: "shell",
      remotes: {
        auth: remote("auth", 5174),
        resources: remote("resources", 5175),
        bookings: remote("bookings", 5176),
        notifications: remote("notifications", 5177),
      },
      shared: ["react", "react-dom", "react-router-dom"],
    }),
  ],
  server: {
    host: true,
    port: 5173,
    proxy: {
      "/api": "http://localhost:4000",
      "/socket.io": { target: "ws://localhost:4000", ws: true },
    },
  },
  preview: { host: true },
  build: { target: "esnext" },
});
