import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
let thisServer;
export default defineConfig(({ mode, command }) => ({
  plugins: [
    tailwindcss(),
    {
      name: "home-control-html",
      configureServer(server) {
        thisServer = server;
      },
      transformIndexHtml(html) {
        if (mode !== "desktop")
          html = html.replace(
            "media-src hcvideo: blob:",
            "media-src 'self' blob:",
          );
        if (mode !== "desktop" && command === "build")
          html = html.replace("connect-src 'none'", "connect-src 'self'");
        if (command === "serve")
          html = html.replace(
            "connect-src 'none'",
            `connect-src 'self' ws://127.0.0.1:${thisServer.httpServer.address().port}`,
          );
        return html;
      },
    },
  ],
  build: {
    outDir:
      mode === "desktop"
        ? "dist-desktop"
        : mode === "demo"
          ? "dist-demo"
          : "dist",
  },
}));
