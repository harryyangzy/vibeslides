import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { deckApiPlugin } from "./src/server/saveSlide";

export default defineConfig({
  plugins: [react(), deckApiPlugin()],
  server: {
    port: 5173,
  },
});
