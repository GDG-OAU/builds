import type { D1Migration } from "@cloudflare/vitest-plugin";

// The test runner adds the migrations as a binding (see vitest.config.ts).
declare global {
  namespace Cloudflare {
    interface Env {
      TEST_MIGRATIONS: D1Migration[];
    }
  }
}
