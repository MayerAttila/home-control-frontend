import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
let thisServer;
export default defineConfig(({ mode, command }) => ({
  publicDir: mode === "desktop" ? false : "public",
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
        if (mode !== "desktop")
          html = html
            .replace("initial-scale=1", "initial-scale=1, viewport-fit=cover")
            .replace(
              "<title>",
              '<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#101825"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="icon" href="/icon.svg"><title>',
            );
        return html;
      },
    },
  ],
  build: {
    outDir:
      mode === "pwa"
        ? "dist-pwa"
        : mode === "desktop"
          ? "dist-desktop"
          : mode === "demo"
            ? "dist-demo"
            : "dist",
  },
}));
