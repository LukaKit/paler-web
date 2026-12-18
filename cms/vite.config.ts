import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// The staff app is served by the same Hosting site as the public web, under /admin.
// Workspaces build in order (web, then cms), so the staff app writes its output into
// the web build after React Router has produced it.
export default defineConfig({
  base: "/admin/",
  plugins: [tailwindcss(), react()],
  build: {
    outDir: "../web/build/client/admin",
    emptyOutDir: true,
  },
  server: {
    port: 5274,
    strictPort: true,
  },
});
