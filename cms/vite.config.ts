import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// The staff app is served by the same Hosting site as the public web, under /pisarna
// (not /admin, the first address bots try; what protects the data is the login and the rules).
// Workspaces build in order (web, then cms), so the staff app writes its output into
// the web build after React Router has produced it.
export default defineConfig({
  base: "/pisarna/",
  plugins: [tailwindcss(), react()],
  build: {
    outDir: "../web/build/client/pisarna",
    emptyOutDir: true,
  },
  server: {
    port: 5274,
    strictPort: true,
  },
});
