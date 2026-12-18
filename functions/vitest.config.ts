import { defineConfig } from "vitest/config";

// Rules tests share one emulator and clear it between tests, so files run one at a time.
// `npm test` starts Firestore and Storage emulators around Vitest, on their own ports
// (firebase.test.json) so tests can run while `npm run dev` is up.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    environment: "node",
    fileParallelism: false,
  },
});
