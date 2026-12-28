import { createServer } from "vite";
import { fileURLToPath } from "node:url";
export async function desktopServer() {
  const server = await createServer({
    root: fileURLToPath(new URL(".", import.meta.url)),
    mode: "desktop",
    server: { host: "127.0.0.1", port: 5173, strictPort: false },
  });
  await server.listen();
  return server;
}
