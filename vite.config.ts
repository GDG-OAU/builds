import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** One dev server on :5173 runs the web app and the Worker (API, D1) together. */
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
});
