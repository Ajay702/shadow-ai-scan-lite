import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// In the production build the browser itself forbids any outgoing fetch/XHR/WebSocket/beacon:
// connect-src 'none'. (Not applied in dev, where Vite needs a websocket for hot reload.)
const lockdown: Plugin = {
  name: "csp-lockdown",
  apply: "build",
  transformIndexHtml: (html) =>
    html.replace(
      "<head>",
      `<head>\n    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; form-action 'none'; base-uri 'none'" />`,
    ),
};

export default defineConfig({
  plugins: [react(), tailwindcss(), lockdown],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { chunkSizeWarningLimit: 4000 },
});
